"""End-to-end API tests using SQLite in-memory."""
import pytest
import asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

# Patch settings before importing app
import os
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_api.db"
os.environ["REDIS_URL"] = "redis://localhost:6379/0"
os.environ["SECRET_KEY"] = "test-secret-key-for-testing-only"
os.environ["THREAT_MODEL_PATH"] = "/home/claude/devsecops/ml/models/threat_model.joblib"

from app.main import app
from app.core.database import Base, get_db
from sqlalchemy.ext.asyncio import AsyncSession

TEST_DB_URL = "sqlite+aiosqlite:///./test_api.db"
test_engine = create_async_engine(TEST_DB_URL, echo=False)
TestSessionLocal = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)

async def override_get_db():
    async with TestSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="session", autouse=True)
def setup_db():
    asyncio.run(_setup())

async def _setup():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@pytest.fixture
def client():
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

@pytest.mark.asyncio
async def test_health(client):
    async with client as c:
        r = await c.get("/health")
        assert r.status_code == 200
        assert r.json()["status"] == "healthy"

@pytest.mark.asyncio
async def test_register(client):
    async with client as c:
        r = await c.post("/api/v1/auth/register", json={
            "email": "test@example.com",
            "username": "testuser",
            "password": "password123",
            "full_name": "Test User"
        })
        assert r.status_code == 201, r.text
        data = r.json()
        assert data["email"] == "test@example.com"
        assert "id" in data

@pytest.mark.asyncio
async def test_register_duplicate(client):
    async with client as c:
        payload = {"email": "dup@example.com", "username": "dupuser", "password": "password123"}
        await c.post("/api/v1/auth/register", json=payload)
        r = await c.post("/api/v1/auth/register", json=payload)
        assert r.status_code == 400

@pytest.mark.asyncio
async def test_login(client):
    async with client as c:
        await c.post("/api/v1/auth/register", json={
            "email": "login@example.com", "username": "loginuser", "password": "password123"
        })
        r = await c.post("/api/v1/auth/login", json={
            "email": "login@example.com", "password": "password123"
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert "access_token" in data
        assert "refresh_token" in data

@pytest.mark.asyncio
async def test_login_wrong_password(client):
    async with client as c:
        r = await c.post("/api/v1/auth/login", json={
            "email": "nobody@example.com", "password": "wrong"
        })
        assert r.status_code == 401

@pytest.mark.asyncio
async def test_full_pipeline_flow(client):
    async with client as c:
        # Register + login
        await c.post("/api/v1/auth/register", json={
            "email": "pipeline@example.com", "username": "pipeuser", "password": "password123"
        })
        login = await c.post("/api/v1/auth/login", json={
            "email": "pipeline@example.com", "password": "password123"
        })
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        proj = await c.post("/api/v1/projects/", json={
            "name": "Test Project", "description": "CI pipeline"
        }, headers=headers)
        assert proj.status_code == 201
        project_id = proj.json()["id"]

        # Create pipeline
        pipe = await c.post("/api/v1/pipelines/", json={
            "name": "Build Pipeline", "project_id": project_id
        }, headers=headers)
        assert pipe.status_code == 201
        pipeline_id = pipe.json()["id"]

        # Trigger LOW risk run
        run = await c.post("/api/v1/pipelines/runs", json={
            "pipeline_id": pipeline_id,
            "artifact": {
                "lines_of_code": 500, "dependencies": 10,
                "misconfigurations": 1, "known_vulnerabilities": 2,
                "privilege_issues": 0, "runtime_anomaly": 0
            }
        }, headers=headers)
        assert run.status_code == 201, run.text
        rd = run.json()
        assert rd["risk_level"] in ("LOW", "MEDIUM", "HIGH")
        assert rd["response_action"] in ("Deployment Allowed", "Manual Security Review", "Pipeline Blocked")
        assert 0.0 <= rd["threat_probability"] <= 1.0
        run_id = rd["id"]

        # Fetch run detail
        detail = await c.get(f"/api/v1/pipelines/runs/{run_id}", headers=headers)
        assert detail.status_code == 200
        assert detail.json()["id"] == run_id

        # Trigger HIGH risk run
        high_run = await c.post("/api/v1/pipelines/runs", json={
            "pipeline_id": pipeline_id,
            "artifact": {
                "lines_of_code": 9000, "dependencies": 48,
                "misconfigurations": 9, "known_vulnerabilities": 14,
                "privilege_issues": 4, "runtime_anomaly": 1
            }
        }, headers=headers)
        assert high_run.status_code == 201
        hr = high_run.json()
        assert hr["risk_level"] == "HIGH"
        assert hr["status"] == "BLOCKED"
        assert hr["zero_trust_decision"] == "Access Denied"
        assert hr["response_action"] == "Pipeline Blocked"

        # Dashboard stats
        stats = await c.get("/api/v1/pipelines/dashboard/stats", headers=headers)
        assert stats.status_code == 200
        sd = stats.json()
        assert sd["total_runs"] >= 2
        assert sd["high_risk"] >= 1

@pytest.mark.asyncio
async def test_projects_crud(client):
    async with client as c:
        await c.post("/api/v1/auth/register", json={
            "email": "crud@example.com", "username": "cruduser", "password": "password123"
        })
        login = await c.post("/api/v1/auth/login", json={
            "email": "crud@example.com", "password": "password123"
        })
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        # Create
        p = await c.post("/api/v1/projects/", json={"name": "Proj A"}, headers=headers)
        assert p.status_code == 201
        pid = p.json()["id"]

        # List
        lst = await c.get("/api/v1/projects/", headers=headers)
        assert lst.status_code == 200
        assert any(x["id"] == pid for x in lst.json())

        # Get
        g = await c.get(f"/api/v1/projects/{pid}", headers=headers)
        assert g.status_code == 200

        # Delete
        d = await c.delete(f"/api/v1/projects/{pid}", headers=headers)
        assert d.status_code == 204

        # Confirm gone
        g2 = await c.get(f"/api/v1/projects/{pid}", headers=headers)
        assert g2.status_code == 404

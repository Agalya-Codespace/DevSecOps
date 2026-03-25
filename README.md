# 🛡️ AI-Driven DevSecOps Platform

> A Harness.io-inspired CI/CD platform with a built-in **9-module AI security pipeline** — autonomous threat detection, zero-trust enforcement, and self-healing incident response.

**By:** Agalya S  — RMD Engineering College, Chennai

---

## ⚡ One-Command Start

### Windows (PowerShell) — Recommended
```powershell
powershell -ExecutionPolicy Bypass -File start.ps1
```

### Windows (Command Prompt / Double-click)
```
start.bat
```

### Mac / Linux
```bash
./start.sh
```

**That's it.** The script will automatically:
1. Create a secure `.env` with a random secret key
2. Build all Docker images
3. Train the ML threat detection model (~30s, first run only)
4. Start PostgreSQL, Redis, Backend API, Celery Worker, Frontend
5. Wait until healthy → open **http://localhost:3000** in your browser

**Stop everything:**
- Windows PowerShell: `.\stop.ps1`
- Windows CMD: `stop.bat`
- Mac/Linux: `./stop.sh`

> **Only requirement: [Docker Desktop](https://www.docker.com/products/docker-desktop/) must be installed and running.**

---

## Access URLs

| Service | URL |
|---------|-----|
| **Dashboard** | http://localhost:3000 |
| **Backend API** | http://localhost:8000 |
| **Swagger Docs** | http://localhost:8000/api/docs |

---

## First Steps After Starting

1. Open **http://localhost:3000/register** → create your account
2. **Projects** → New Project → fill in name
3. **Pipelines** → New Pipeline → assign to your project
4. Click **Trigger Run** → enter artifact metrics → **Run Analysis**
5. View the full **AI Security Report** with all 9 module outputs

---

## Architecture — 9 Security Modules

```
Layer 1: Data Collection
  Source Code · IaC Templates · Container Images · Logs
        │
        ▼ (Asynchronous Event-Driven)
Layer 2: AI Intelligence
  M3: Threat Detection    — Random Forest ML (AUC=0.974)
  M4: Anomaly Detection   — Runtime behavioral analysis
  M5: LLM Triage          — Claude AI semantic reasoning
  M6: Risk Scoring        — HIGH / MEDIUM / LOW
        │
        ▼
Layer 3: Security Automation
  M7: Zero Trust          — "Never Trust, Always Verify"
  M8: Incident Response   — Auto block / rollback / rotate creds
  M9: Monitoring          — Dashboard + ML feedback loop
```

| # | Module | Description |
|---|--------|-------------|
| 1 | Artifact Collection | LOC, deps, CVEs, misconfigs, privileges, anomalies |
| 2 | Security Scanning | Composite SAST + container + IaC scan score |
| 3 | Threat Detection | Random Forest classifier (AUC = 0.974) |
| 4 | Anomaly Detection | Runtime behavioral baseline analysis |
| 5 | LLM Triage | Claude AI vulnerability severity classification |
| 6 | Risk Scoring | Unified HIGH / MEDIUM / LOW aggregation |
| 7 | Zero Trust | Per-request policy enforcement |
| 8 | Incident Response | Automated block, rollback, credential rotation |
| 9 | Monitoring | Real-time dashboard + ML retraining loop |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI + Python 3.11 |
| Database | PostgreSQL 16 |
| Cache & Queue | Redis 7 + Celery |
| ML | scikit-learn · XGBoost |
| LLM (optional) | Anthropic Claude API |
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Containers | Docker + Docker Compose |
| Web Server | Nginx + Uvicorn |

---

## Optional: Enable Claude AI Triage

Add your key to `.env` after it's generated:
```
ANTHROPIC_API_KEY=sk-ant-...
```
Without it, rule-based triage runs automatically (fully functional).

---

## Project Structure

```
devsecops/
├── start.ps1 / start.bat / start.sh   ← ONE COMMAND (pick your OS)
├── stop.ps1  / stop.bat  / stop.sh    ← Stop everything
├── docker-compose.yml                 ← All 5 services
├── .env.example                       ← Config template
├── backend/
│   ├── app/
│   │   ├── api/v1/           REST endpoints
│   │   ├── core/             Config, DB, JWT security, Celery
│   │   ├── models/           SQLAlchemy ORM
│   │   ├── schemas/          Pydantic validation
│   │   └── services/
│   │       └── pipeline_service.py   ← All 9 AI modules
│   ├── ml/train.py           Model training script
│   └── tests/                29 tests (100% passing)
├── frontend/
│   └── src/
│       ├── pages/            Dashboard, Projects, Pipelines, RunDetail
│       └── components/       Layout, StatCard, RiskBadge, StatusBadge
└── ml/
    ├── train.py              Training script
    └── models/               Saved model artifacts
```

---

## ML Model Performance

| Model | AUC | Accuracy |
|-------|-----|----------|
| **Random Forest** | **0.974** | 0.916 |
| XGBoost | 0.971 | 0.900 |

---

*"AI-driven automation can transform DevSecOps from a reactive practice into a proactive, intelligent, and self-healing security paradigm."*
*— Dr. Sudha K, Agalya S, Akshaya R · RMD Engineering College, Chennai*

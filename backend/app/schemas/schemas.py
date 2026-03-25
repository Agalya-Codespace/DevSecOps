"""Pydantic schemas for API request/response validation."""
from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


# ── Auth ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8)
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: UUID
    email: str
    username: str
    full_name: Optional[str]
    is_active: bool
    is_admin: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


# ── Projects ─────────────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    repo_url: Optional[str] = None


class ProjectOut(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    repo_url: Optional[str]
    owner_id: UUID
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Pipelines ─────────────────────────────────────────────────────────────────

class PipelineCreate(BaseModel):
    name: str
    project_id: UUID
    config: Optional[Dict[str, Any]] = None


class PipelineOut(BaseModel):
    id: UUID
    name: str
    project_id: UUID
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Pipeline Runs ─────────────────────────────────────────────────────────────

class ArtifactInput(BaseModel):
    """Module 1 — Pipeline artifact features submitted for analysis."""
    lines_of_code: int = Field(ge=0, default=500)
    dependencies: int = Field(ge=0, default=10)
    misconfigurations: int = Field(ge=0, default=2)
    known_vulnerabilities: int = Field(ge=0, default=3)
    privilege_issues: int = Field(ge=0, default=1)
    runtime_anomaly: int = Field(ge=0, le=1, default=0)


class PipelineRunCreate(BaseModel):
    pipeline_id: UUID
    artifact: ArtifactInput


class SecurityAnalysisResult(BaseModel):
    """Full security analysis output from all 9 modules."""
    # Module 2
    scan_score: int
    # Module 3
    threat_probability: float
    threat_detected: bool
    # Module 4
    anomaly_status: str
    # Module 5
    triage_summary: str
    triage_severity: str
    # Module 6
    risk_score_value: int
    risk_level: str
    # Module 7
    zero_trust_decision: str
    # Module 8
    response_action: str
    response_details: Dict[str, Any]


class PipelineRunOut(BaseModel):
    id: UUID
    pipeline_id: UUID
    status: str
    started_at: datetime
    completed_at: Optional[datetime]
    lines_of_code: int
    dependencies: int
    misconfigurations: int
    known_vulnerabilities: int
    privilege_issues: int
    runtime_anomaly: int
    scan_score: int
    threat_probability: float
    threat_detected: bool
    anomaly_status: str
    triage_summary: Optional[str]
    triage_severity: Optional[str]
    risk_score_value: int
    risk_level: str
    zero_trust_decision: Optional[str]
    response_action: Optional[str]
    response_details: Optional[Dict[str, Any]]

    model_config = {"from_attributes": True}


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_runs: int
    high_risk: int
    medium_risk: int
    low_risk: int
    threats_detected: int
    pipelines_blocked: int
    anomalies_detected: int
    avg_threat_probability: float

"""
ORM Models for AI-DevSecOps Platform
"""
import uuid
from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import (
    Boolean, Column, DateTime, Enum, Float, ForeignKey,
    Integer, String, Text, JSON
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class RiskLevel(str, PyEnum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class PipelineStatus(str, PyEnum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    BLOCKED = "BLOCKED"
    ALLOWED = "ALLOWED"
    FAILED = "FAILED"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    projects = relationship("Project", back_populates="owner")
    pipeline_runs = relationship("PipelineRun", back_populates="triggered_by_user")


class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    repo_url = Column(String(500), nullable=True)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="projects")
    pipelines = relationship("Pipeline", back_populates="project")


class Pipeline(Base):
    __tablename__ = "pipelines"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    config = Column(JSON, nullable=True)  # Pipeline YAML config as JSON
    created_at = Column(DateTime(timezone=True), default=utcnow)

    project = relationship("Project", back_populates="pipelines")
    runs = relationship("PipelineRun", back_populates="pipeline")


class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pipeline_id = Column(UUID(as_uuid=True), ForeignKey("pipelines.id"), nullable=False)
    triggered_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    status = Column(Enum(PipelineStatus), default=PipelineStatus.PENDING)
    started_at = Column(DateTime(timezone=True), default=utcnow)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Module 1: Artifact features
    lines_of_code = Column(Integer, default=0)
    dependencies = Column(Integer, default=0)
    misconfigurations = Column(Integer, default=0)
    known_vulnerabilities = Column(Integer, default=0)
    privilege_issues = Column(Integer, default=0)
    runtime_anomaly = Column(Integer, default=0)

    # Module 2: Scan
    scan_score = Column(Integer, default=0)

    # Module 3: Threat detection
    threat_probability = Column(Float, default=0.0)
    threat_detected = Column(Boolean, default=False)

    # Module 4: Anomaly
    anomaly_status = Column(String(50), default="Normal")

    # Module 5: LLM Triage
    triage_summary = Column(Text, nullable=True)
    triage_severity = Column(String(20), nullable=True)

    # Module 6: Risk score
    risk_score_value = Column(Integer, default=0)
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.LOW)

    # Module 7: Zero Trust
    zero_trust_decision = Column(String(100), nullable=True)

    # Module 8: Incident response
    response_action = Column(String(100), nullable=True)
    response_details = Column(JSON, nullable=True)

    pipeline = relationship("Pipeline", back_populates="runs")
    triggered_by_user = relationship("User", back_populates="pipeline_runs")

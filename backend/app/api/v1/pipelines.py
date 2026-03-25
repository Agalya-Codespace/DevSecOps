from datetime import datetime, timezone
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.database import get_db
from app.models.models import Pipeline, PipelineRun, PipelineStatus
from app.schemas.schemas import (
    PipelineCreate, PipelineOut, PipelineRunCreate, PipelineRunOut, DashboardStats
)
from app.services.pipeline_service import run_full_pipeline

router = APIRouter(prefix="/pipelines", tags=["Pipelines"])


@router.post("/", response_model=PipelineOut, status_code=status.HTTP_201_CREATED)
async def create_pipeline(
    data: PipelineCreate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    pipeline = Pipeline(**data.model_dump())
    db.add(pipeline)
    await db.flush()
    await db.refresh(pipeline)
    return pipeline


@router.get("/", response_model=List[PipelineOut])
async def list_pipelines(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Pipeline).order_by(Pipeline.created_at.desc()))
    return result.scalars().all()


@router.post("/runs", response_model=PipelineRunOut, status_code=status.HTTP_201_CREATED)
async def trigger_pipeline_run(
    data: PipelineRunCreate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    """Trigger a new pipeline run — runs all 9 AI security modules."""
    # Verify pipeline exists
    result = await db.execute(select(Pipeline).where(Pipeline.id == data.pipeline_id))
    pipeline = result.scalar_one_or_none()
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")

    # Create run record
    run = PipelineRun(
        pipeline_id=data.pipeline_id,
        triggered_by=current_user.id,
        status=PipelineStatus.RUNNING,
        **data.artifact.model_dump(),
    )
    db.add(run)
    await db.flush()

    # Execute the full AI security pipeline
    try:
        analysis = await run_full_pipeline(data.artifact.model_dump())

        # Update run with all module outputs
        run.scan_score = analysis["scan_score"]
        run.threat_probability = analysis["threat_probability"]
        run.threat_detected = analysis["threat_detected"]
        run.anomaly_status = analysis["anomaly_status"]
        run.triage_summary = analysis["triage_summary"]
        run.triage_severity = analysis["triage_severity"]
        run.risk_score_value = analysis["risk_score_value"]
        run.risk_level = analysis["risk_level"]
        run.zero_trust_decision = analysis["zero_trust_decision"]
        run.response_action = analysis["response_action"]
        run.response_details = analysis["response_details"]

        # Set pipeline status based on response
        if analysis["risk_level"] == "HIGH":
            run.status = PipelineStatus.BLOCKED
        else:
            run.status = PipelineStatus.ALLOWED

        run.completed_at = datetime.now(timezone.utc)
    except Exception as exc:
        run.status = PipelineStatus.FAILED
        run.completed_at = datetime.now(timezone.utc)
        raise HTTPException(status_code=500, detail=f"Pipeline analysis failed: {str(exc)}")

    await db.flush()
    await db.refresh(run)
    return run


@router.get("/runs", response_model=List[PipelineRunOut])
async def list_runs(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
    limit: int = 50,
):
    result = await db.execute(
        select(PipelineRun).order_by(PipelineRun.started_at.desc()).limit(limit)
    )
    return result.scalars().all()


@router.get("/runs/{run_id}", response_model=PipelineRunOut)
async def get_run(
    run_id: UUID,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(PipelineRun).where(PipelineRun.id == run_id))
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
):
    """Aggregate security statistics for the monitoring dashboard."""
    from sqlalchemy import case, cast, Float

    result = await db.execute(
        select(
            func.count(PipelineRun.id).label("total"),
            func.sum(case((PipelineRun.risk_level == "HIGH", 1), else_=0)).label("high"),
            func.sum(case((PipelineRun.risk_level == "MEDIUM", 1), else_=0)).label("medium"),
            func.sum(case((PipelineRun.risk_level == "LOW", 1), else_=0)).label("low"),
            func.sum(case((PipelineRun.threat_detected == True, 1), else_=0)).label("threats"),
            func.sum(case((PipelineRun.status == "BLOCKED", 1), else_=0)).label("blocked"),
            func.sum(case((PipelineRun.anomaly_status == "Anomaly Detected", 1), else_=0)).label("anomalies"),
            func.avg(PipelineRun.threat_probability).label("avg_prob"),
        )
    )
    row = result.one()
    return DashboardStats(
        total_runs=row.total or 0,
        high_risk=row.high or 0,
        medium_risk=row.medium or 0,
        low_risk=row.low or 0,
        threats_detected=row.threats or 0,
        pipelines_blocked=row.blocked or 0,
        anomalies_detected=row.anomalies or 0,
        avg_threat_probability=float(row.avg_prob or 0.0),
    )

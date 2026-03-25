import asyncio
from app.core.celery_app import celery_app
from app.core.logging import logger


@celery_app.task(bind=True, max_retries=3)
def retrain_model_task(self, feedback_data: list):
    """Background task to retrain the ML model with new feedback data."""
    try:
        from app.services.pipeline_service import _ml
        result = _ml.retrain(feedback_data)
        logger.info("Model retrained via celery task", result=result)
        return result
    except Exception as exc:
        logger.error("Model retraining failed", error=str(exc))
        raise self.retry(exc=exc, countdown=60)


@celery_app.task
def send_security_alert(run_id: str, risk_level: str, response_action: str):
    """Placeholder for sending security alerts (email/Slack/PagerDuty)."""
    logger.info(
        "Security alert dispatched",
        run_id=run_id,
        risk_level=risk_level,
        action=response_action,
    )
    # In production: integrate with SMTP / Slack webhook / PagerDuty
    return {"sent": True, "run_id": run_id}

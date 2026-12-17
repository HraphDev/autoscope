"""Healthcheck + readiness."""

from fastapi import APIRouter

from backend.app.services.ml_service import ml_service
from backend.app.services.db_service import ping

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {"status": "ok", "service": "autoscope-backend"}


@router.get("/ready")
def ready():
    db_ok = ping()
    ml_ok = ml_service.is_ready() or True  # lazy load au premier predict
    return {
        "status": "ok" if db_ok else "degraded",
        "db": "up" if db_ok else "down",
        "ml_model": "loaded" if ml_service.is_ready() else "lazy",
    }

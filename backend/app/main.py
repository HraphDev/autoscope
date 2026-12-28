"""Point d'entrée FastAPI AutoScope."""

import os
import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from backend.app.routers import health, predict, cars, recommendations, parts, market, vehicles
from backend.app import auth

app = FastAPI(
    title="AutoScope API",
    description="Plateforme intelligente d'analyse automobile et de pièces de rechange",
    version="1.0.0",
)

# CORS
origins = os.getenv(
    "BACKEND_CORS_ORIGINS", "http://localhost:5173,http://localhost:3000"
).split(",")

app.middleware("http")(auth.require_auth)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(health.router)
app.include_router(predict.router)
app.include_router(cars.router)
app.include_router(recommendations.router)
app.include_router(parts.router)
app.include_router(market.router)
app.include_router(vehicles.router)

# Prometheus /metrics
Instrumentator().instrument(app).expose(app, endpoint="/metrics")


@app.get("/")
def root():
    return {
        "name": "AutoScope API",
        "version": "1.0.0",
        "docs": "/docs",
        "metrics": "/metrics",
        "health": "/health",
    }

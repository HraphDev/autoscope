
# Architecture AutoScope

## Vue d'ensemble

7 couches :

1. Data Sources (cars.csv + parts)
2. Data Engineering (cleaning + feature engineering)
3. Storage (PostgreSQL)
4. ML (entraînement, évaluation)
5. Backend (FastAPI)
6. Frontend (React)
7. Deployment (Docker Compose)

(Diagramme détaillé à compléter en Phase 5)

## Décisions techniques

| Choix | Justification |
|---|---|
| PostgreSQL | Relationnel, FK, requêtes complexes |
| FastAPI | Python natif, Swagger auto |
| React+Vite | Écosystème mature, hot reload |
| XGBoost | Meilleur sur données tabulaires |
| Docker Compose | Reproductibilité 3 services |



                        ┌──────────────────────────┐
                        │      GitHub Actions      │
                        │  lint · pytest · Pandera │
                        │  DVC pull · Docker build │
                        └────────────┬─────────────┘
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                          DVC (Data Versioning)                          │
│  cars.csv · vehicles_ref/ · parts/ · data/processed/ · models/          │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                      Prefect (Orchestration DAG)                        │
│  ingest → validate(Pandera) → clean/merge → load PostgreSQL → train     │
└───────────────┬───────────────────────────────────────┬─────────────────┘
                │                                       │
                ▼                                       ▼
     ┌─────────────────────┐                 ┌─────────────────────┐
     │   MLflow Tracking   │                 │   MLflow Registry   │
     │  runs, params,      │  ───────────►   │  Staging → Prod     │
     │  métriques, plots   │                 │  price_model vX     │
     └─────────────────────┘                 └──────────┬──────────┘
                                                       │
                                                       ▼
┌─────────────────────┐   ┌────────────────────┐   ┌────────────────────┐
│   Feast (option)    │   │   PostgreSQL       │   │   FastAPI          │
│  FeatureViews       │   │ cars, parts, ref,  │   │  /predict-price    │
│  vehicle_age...     │   │ runs, predictions  │   │  /parts/compat...  │
└─────────────────────┘   └────────────────────┘   │  /metrics          │
                                                    └─────────┬──────────┘
                                                              │
                          ┌───────────────────────────────────┼───────────────────┐
                          ▼                                   ▼                   ▼
                 ┌─────────────────┐                 ┌─────────────────┐  ┌──────────────┐
                 │   React + Vite  │                 │   Prometheus    │  │  Evidently   │
                 │   Frontend UI   │                 │   + Grafana     │  │  Data Drift  │
                 └─────────────────┘                 └─────────────────┘  └──────────────┘
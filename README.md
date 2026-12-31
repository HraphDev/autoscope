# AutoScope

Plateforme web d’analyse automobile et de pièces détachées.

## Fonctionnalités

- Estimation du prix d’un véhicule, avec mise à jour en direct
- Exploration des annonces et détection des bonnes affaires
- Recommandation de véhicules
- Analyse du marché
- Recherche et compatibilité de pièces
- Inscription et connexion (JWT)
- Mode clair et sombre

## Technologies

| Domaine | Outils |
|---|---|
| Données | Pandas, Pandera, Prefect, DVC |
| Machine learning | scikit-learn, XGBoost, MLflow, Feast |
| Application | FastAPI, PostgreSQL, React, Vite, MUI |
| Déploiement | Docker Compose, Kubernetes, Terraform |
| Supervision | Prometheus, Grafana, Evidently |

## Modèle

XGBoost : R² = 0,924, MAE = 3 150 $ sur le jeu de test.

## Prérequis

- Python 3.11
- Node.js 22
- Docker Desktop

Les données (`data/`) et le modèle (`models/`) ne sont pas versionnés dans Git. Il faut les obtenir avant le lancement.

## Installation (Windows PowerShell)

```powershell
git clone https://github.com/HraphDev/autoscope.git
cd autoscope
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-api.txt
cd frontend
npm ci
cd ..
$env:JWT_SECRET = python -c "import secrets; print(secrets.token_hex(32))"
```

## Lancement avec Docker

```powershell
docker compose up -d --build postgres mlflow backend frontend prometheus grafana
```

| Service | Adresse |
|---|---|
| Application | http://localhost:3000 |
| API (Swagger) | http://localhost:8000/docs |
| MLflow | http://localhost:5000 |
| Grafana | http://localhost:3001 |

## Lancement en développement

```powershell
docker compose up -d postgres mlflow
uvicorn backend.app.main:app --port 8000 --reload
```

Dans un second terminal :

```powershell
cd frontend
npm run dev
```

L’application est alors sur http://localhost:5173.

## Entraînement et tests

```powershell
python src\ml\train.py
python -m pytest tests
```

## Limites

Les prix proviennent d’annonces américaines (Cars.com, avril 2023), en dollars. Ils ne représentent pas le marché marocain.

## Équipe

BOUHIA Achraf, BENTALHA Ilyass, BELHAFIANE Rayyane (EMSI Casablanca).
Encadrant : Dr Mohammed EL BAKKALI.

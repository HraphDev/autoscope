@'
# 🚗 AutoScope

Plateforme intelligente d'analyse automobile et de gestion des pièces de rechange.

## 🎯 Objectif

AutoScope exploite des données de voitures d'occasion et de pièces détachées pour fournir :

- Estimation du prix d'un véhicule (Machine Learning)
- Analyse du marché automobile
- Recommandation de véhicules
- Détection de bonnes affaires
- Recherche et vérification de compatibilité de pièces

## 🛠 Stack technique

- **Data** : Python, Pandas, NumPy
- **ML** : Scikit-learn, XGBoost
- **Base de données** : PostgreSQL
- **Backend** : FastAPI
- **Frontend** : React + Vite
- **Déploiement** : Docker Compose

## 📋 Prérequis

- Python 3.11+
- PostgreSQL 15+
- Node.js 20+
- Docker + Docker Compose

## 🚀 Installation rapide

```bash
git clone git@github.com:<ton-username>/autoscope.git
cd autoscope
python -m venv .venv
source .venv/bin/activate          # ou .venv\Scripts\activate sur Windows
pip install -r requirements.txt
cp .env.example .env
# éditer .env avec tes valeurs PostgreSQL
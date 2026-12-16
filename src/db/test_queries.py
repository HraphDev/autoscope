"""Tests de requêtes SQL dynamiques sur PostgreSQL (Phase 5)."""

import os
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))
from src.config import DATABASE_URL

db_url = os.getenv("DATABASE_URL", DATABASE_URL)
engine = create_engine(db_url)

queries = {
    "Top 10 marques au Maroc (référentiel)": """
        SELECT make, COUNT(*) AS n_modeles
        FROM vehicles_ref WHERE market = 'MA'
        GROUP BY make ORDER BY n_modeles DESC LIMIT 10
    """,
    "Prix moyen par marque (cars)": """
        SELECT manufacturer_canonical, ROUND(AVG(price), 0) AS prix_moyen
        FROM cars GROUP BY manufacturer_canonical
        ORDER BY prix_moyen DESC LIMIT 10
    """,
    "Filtres compatibles Toyota Corolla": """
        SELECT make, model, filter_type, mann_number, production_window
        FROM part_fitment
        WHERE LOWER(make) = 'toyota' AND LOWER(model) LIKE '%corolla%'
        LIMIT 10
    """,
}

with engine.connect() as conn:
    for title, q in queries.items():
        print(f"\n=== {title} ===")
        df = pd.read_sql(text(q), conn)
        print(df.to_string(index=False))

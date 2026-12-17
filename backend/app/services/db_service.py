"""Service DB : wrapper SQLAlchemy pour les requêtes dynamiques."""

import os
import sys
from pathlib import Path

from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(BASE_DIR))
from src.config import DATABASE_URL


def get_engine():
    url = os.getenv("DATABASE_URL", DATABASE_URL)
    return create_engine(url, pool_pre_ping=True)


engine = get_engine()


def ping() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def query_df(sql: str, params: dict | None = None):
    """Exécute une requête SELECT et retourne une liste de dicts."""
    import pandas as pd
    with engine.connect() as conn:
        df = pd.read_sql(text(sql), conn, params=params or {})
    return df.to_dict(orient="records")

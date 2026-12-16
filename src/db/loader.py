"""Chargement des datasets AutoScope dans PostgreSQL (Phase 5)."""

import io
import os
import sqlite3
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))

RAW_DIR = BASE_DIR / "data" / "raw"
PARTS_DIR = RAW_DIR / "parts"
VEHICLES_REF_DIR = RAW_DIR / "vehicles_ref"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"


def get_database_url() -> str:
    env_url = os.getenv("DATABASE_URL")
    if env_url:
        return env_url
    from src.config import DATABASE_URL
    return DATABASE_URL


def _coerce_df_types(engine, df: pd.DataFrame, table_name: str) -> pd.DataFrame:
    """Aligne les types Pandas sur les types PostgreSQL (tolérant aux valeurs mixtes)."""
    with engine.connect() as conn:
        rows = conn.execute(
            text(
                "SELECT column_name, data_type FROM information_schema.columns "
                "WHERE table_name = :t"
            ),
            {"t": table_name},
        ).fetchall()
    pg_types = {r[0]: r[1] for r in rows}
    out = df.copy()

    def to_int_nullable(series: pd.Series) -> pd.Series:
        """Conversion robuste vers entier nullable, même si la colonne contient
        des chaînes, espaces, virgules, valeurs non numériques ou NaN."""
        cleaned = (
            series.astype(str)
            .str.replace(",", ".", regex=False)
            .str.strip()
            .replace({"": None, "nan": None, "None": None, "NaN": None})
        )
        num = pd.to_numeric(cleaned, errors="coerce")
        # arrondi pour les floats .5 -> int
        num = num.round()
        # conversion finale en Int64 nullable
        return num.astype("Int64")

    def to_numeric_safe(series: pd.Series) -> pd.Series:
        cleaned = (
            series.astype(str)
            .str.replace(",", ".", regex=False)
            .str.strip()
            .replace({"": None, "nan": None, "None": None, "NaN": None})
        )
        return pd.to_numeric(cleaned, errors="coerce")

    for col in out.columns:
        pg_type = pg_types.get(col, "")
        if pg_type in ("integer", "bigint", "smallint"):
            out[col] = to_int_nullable(out[col])
        elif pg_type in ("numeric", "double precision", "real"):
            out[col] = to_numeric_safe(out[col])
    return out


def pg_copy_dataframe(engine, df: pd.DataFrame, table_name: str):
    df = _coerce_df_types(engine, df, table_name)
    buf = io.StringIO()
    df.to_csv(buf, index=False, header=True, na_rep="")
    buf.seek(0)

    raw_conn = engine.raw_connection()
    try:
        cur = raw_conn.cursor()
        cur.execute(f"TRUNCATE TABLE {table_name} RESTART IDENTITY;")
        sql = (
            f"COPY {table_name} ({','.join(df.columns)}) "
            f"FROM STDIN WITH (FORMAT CSV, HEADER TRUE, NULL '')"
        )
        cur.copy_expert(sql, buf)
        raw_conn.commit()
    finally:
        raw_conn.close()


def split_sql_statements(sql_text: str):
    statements = []
    current = []
    in_single_quote = False
    for line in sql_text.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("--"):
            continue
        for ch in line:
            if ch == "'":
                in_single_quote = not in_single_quote
        current.append(line)
        if ";" in line and not in_single_quote:
            joined = "\n".join(current).strip()
            parts = joined.split(";")
            for p in parts[:-1]:
                if p.strip():
                    statements.append(p.strip() + ";")
            rem = parts[-1].strip()
            current = [rem] if rem else []
    tail = "\n".join(current).strip()
    if tail:
        statements.append(tail)
    return statements


def create_schema(engine):
    print("🏗️  Création du schéma PostgreSQL...")
    sql_text = SCHEMA_PATH.read_text(encoding="utf-8-sig")
    stmts = split_sql_statements(sql_text)
    with engine.begin() as conn:
        for stmt in stmts:
            conn.exec_driver_sql(stmt)
    print(f"✅ Schéma créé ({len(stmts)} instructions)")


def load_cars(engine):
    path = PROCESSED_DIR / "cars_enriched.csv"
    if not path.exists():
        path = PROCESSED_DIR / "cars_clean.csv"
    print(f"📥 Chargement cars depuis {path.name}...")
    df = pd.read_csv(path)
    pg_copy_dataframe(engine, df, "cars")
    print(f"✅ cars : {len(df):,} lignes")


def load_vehicles_ref(engine):
    path = VEHICLES_REF_DIR / "modeles-par-marche.csv"
    print(f"📥 Chargement vehicles_ref depuis {path.name}...")
    df = pd.read_csv(path)
    expected = [
        "region", "market", "make_key", "model_key", "make", "model",
        "first_observed_model_year", "last_observed_model_year",
        "observed_year_count", "observation_count", "sources", "label_types",
    ]
    for c in expected:
        if c not in df.columns:
            df[c] = None
    df = df[expected]

    int_cols = [
        "first_observed_model_year",
        "last_observed_model_year",
        "observed_year_count",
        "observation_count",
    ]
    for c in int_cols:
        df[c] = pd.to_numeric(df[c], errors="coerce").astype("Int64")

    pg_copy_dataframe(engine, df, "vehicles_ref")
    print(f"✅ vehicles_ref : {len(df):,} lignes")


def load_parts_from_sqlite(engine):
    sqlite_path = PARTS_DIR / "auto-parts.sqlite"
    if not sqlite_path.exists():
        print(f"⚠️ SQLite introuvable : {sqlite_path}")
        return
    print(f"📥 Lecture SQLite : {sqlite_path.name}")
    sq = sqlite3.connect(str(sqlite_path))

    mappings = [
        ("mann_fitment", "part_fitment"),
        ("catalog_parts", "catalog_parts"),
        ("offers", "part_offers"),
    ]
    for table_src, table_dst in mappings:
        try:
            df = pd.read_sql_query(f"SELECT * FROM {table_src}", sq)
            if df.empty:
                print(f"  ⚠️ {table_src} vide")
                continue
            with engine.connect() as conn:
                cols_db = [
                    r[0] for r in conn.execute(
                        text(
                            "SELECT column_name FROM information_schema.columns "
                            "WHERE table_name = :t ORDER BY ordinal_position"
                        ),
                        {"t": table_dst},
                    ).fetchall()
                ]
            cols_db = [c for c in cols_db if c not in ("fitment_id", "part_id", "offer_id")]
            common_cols = [c for c in cols_db if c in df.columns]
            if not common_cols:
                print(f"  ⚠️ Aucune colonne commune pour {table_src}")
                continue
            df = df[common_cols]
            pg_copy_dataframe(engine, df, table_dst)
            print(f"✅ {table_dst} : {len(df):,} lignes")
        except Exception as e:
            print(f"  ❌ Erreur {table_src} -> {table_dst} : {e}")
    sq.close()


def verify_counts(engine):
    print("\n📊 Vérification des compteurs :")
    tables = ["cars", "vehicles_ref", "part_fitment", "catalog_parts", "part_offers"]
    with engine.connect() as conn:
        for t in tables:
            n = conn.execute(text(f"SELECT COUNT(*) FROM {t}")).scalar()
            print(f"  - {t:<18} : {n:>10,} lignes")


def main():
    db_url = get_database_url()
    print(f"🔌 Connexion PostgreSQL : {db_url.split('@')[-1]}")
    engine = create_engine(db_url)

    create_schema(engine)
    load_cars(engine)
    load_vehicles_ref(engine)
    load_parts_from_sqlite(engine)
    verify_counts(engine)
    print("\n🎉 Phase 5 terminée !")


if __name__ == "__main__":
    main()

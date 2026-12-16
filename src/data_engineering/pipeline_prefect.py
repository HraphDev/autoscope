"""Pipeline Prefect AutoScope : ingest -> validate -> clean -> merge."""

from pathlib import Path
import sys

import pandas as pd
from prefect import flow, task, get_run_logger

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from src.config import CARS_RAW_PATH, CARS_CLEAN_PATH, DATA_PROCESSED_DIR
from src.data_engineering.clean_cars import clean_cars
from src.data_engineering.merge_reference import load_reference, merge_with_reference
from src.data_engineering.validate_schemas import validate_cars


@task
def ingest():
    logger = get_run_logger()
    df = pd.read_csv(CARS_RAW_PATH)
    logger.info(f"📥 {len(df):,} lignes ingérées depuis {CARS_RAW_PATH}")
    return df


@task
def validate(df: pd.DataFrame) -> pd.DataFrame:
    logger = get_run_logger()
    df_valide, rapport = validate_cars(df)
    if rapport["valid"]:
        logger.info("✅ Validation Pandera OK")
    else:
        logger.warning(f"⚠️ {len(rapport['errors'])} erreurs de validation (non bloquant)")
    return df_valide


@task
def clean(df: pd.DataFrame) -> pd.DataFrame:
    logger = get_run_logger()
    df_clean = clean_cars(df)
    logger.info(f"🧹 {len(df_clean):,} lignes après cleaning")
    return df_clean


@task
def merge(df_clean: pd.DataFrame) -> pd.DataFrame:
    logger = get_run_logger()
    ref = load_reference()
    df_enriched = merge_with_reference(df_clean, ref)
    logger.info(f"🔗 {len(df_enriched):,} lignes après fusion")
    return df_enriched


@flow(name="autoscope-data-pipeline")
def autoscope_pipeline():
    logger = get_run_logger()
    logger.info("🚀 Démarrage pipeline Prefect AutoScope")
    df = ingest()
    df = validate(df)
    df_clean = clean(df)
    df_enriched = merge(df_clean)

    DATA_PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    df_clean.to_csv(CARS_CLEAN_PATH, index=False)
    out = DATA_PROCESSED_DIR / "cars_enriched.csv"
    df_enriched.to_csv(out, index=False)
    logger.info(f"💾 Sauvegardés : {CARS_CLEAN_PATH}, {out}")
    logger.info("🎉 Pipeline terminé")
    return out


if __name__ == "__main__":
    autoscope_pipeline()

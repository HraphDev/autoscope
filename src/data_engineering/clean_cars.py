
from pathlib import Path
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from src.config import CARS_RAW_PATH, CARS_CLEAN_PATH, DATA_PROCESSED_DIR

# ============================================================
# PARAMÈTRES DE NETTOYAGE
# ============================================================
MIN_PRICE = 500
MAX_PRICE = 500_000
MIN_YEAR = 1990
MAX_YEAR = 2026
MAX_MILEAGE = 500_000

DROP_COLUMNS_LEAKAGE = ["price_drop", "seller_rating", "driver_rating", "driver_reviews_num"]
DROP_COLUMNS_LOW_VALUE = ["interior_color", "exterior_color", "mpg"]
CATEGORICAL_IMPUTE_UNKNOWN = ["engine", "transmission", "drivetrain", "fuel_type"]
CATEGORICAL_IMPUTE_MODE = ["accidents_or_damage", "one_owner", "personal_use_only"]


def clean_cars(df: pd.DataFrame) -> pd.DataFrame:
    """Nettoie cars.csv selon les règles de la Phase 3.2."""
    initial = len(df)
    log = []

    # 1. Doublons exacts
    before = len(df)
    df = df.drop_duplicates()
    log.append(f"Doublons exacts supprimés : {before - len(df):,}")

    # 2. Doublons métier (manufacturer, model, year, mileage, price)
    key_cols = ["manufacturer", "model", "year", "mileage", "price"]
    before = len(df)
    df = df.drop_duplicates(subset=key_cols, keep="first")
    log.append(f"Doublons métier supprimés : {before - len(df):,}")

    # 3. Drop colonnes Data Leakage
    to_drop = [c for c in DROP_COLUMNS_LEAKAGE if c in df.columns]
    df = df.drop(columns=to_drop)
    log.append(f"Colonnes Data Leakage droppées : {to_drop}")

    # 4. Drop colonnes faible valeur
    to_drop = [c for c in DROP_COLUMNS_LOW_VALUE if c in df.columns]
    df = df.drop(columns=to_drop)
    log.append(f"Colonnes faible valeur droppées : {to_drop}")

    # 5. Filtres numériques
    before = len(df)
    df = df[df["price"].between(MIN_PRICE, MAX_PRICE)]
    log.append(f"Prix hors [{MIN_PRICE}, {MAX_PRICE}] : {before - len(df):,} supprimés")

    before = len(df)
    df = df[df["year"].between(MIN_YEAR, MAX_YEAR)]
    log.append(f"Année hors [{MIN_YEAR}, {MAX_YEAR}] : {before - len(df):,} supprimés")

    before = len(df)
    df = df[(df["mileage"].isna()) | (df["mileage"] <= MAX_MILEAGE)]
    log.append(f"Mileage > {MAX_MILEAGE} : {before - len(df):,} supprimés")

    # 6. Imputation catégorielles -> "Unknown"
    for col in CATEGORICAL_IMPUTE_UNKNOWN:
        if col in df.columns:
            df[col] = df[col].fillna("Unknown")

    # 7. Imputation catégorielles -> mode
    for col in CATEGORICAL_IMPUTE_MODE:
        if col in df.columns:
            mode = df[col].mode(dropna=True)
            if not mode.empty:
                df[col] = df[col].fillna(mode.iloc[0])

    # 8. Mileage manquant -> médiane par manufacturer+model (fallback médiane globale)
    if "mileage" in df.columns and df["mileage"].isna().any():
        median_global = df["mileage"].median()
        df["mileage"] = df["mileage"].fillna(median_global)
        log.append(f"Mileage manquant imputé (médiane globale = {median_global:,.0f})")

    # 9. Uniformisation des noms (minuscule + strip)
    for col in ["manufacturer", "model"]:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().str.title()

    # 10. Reset index
    df = df.reset_index(drop=True)

    print("\n".join(f"  - {l}" for l in log))
    print(f"\n📊 Lignes avant  : {initial:,}")
    print(f"📊 Lignes après  : {len(df):,}")
    print(f"📉 Supprimées     : {initial - len(df):,} ({(initial - len(df)) / initial * 100:.2f}%)")
    return df


def main():
    DATA_PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    print(f"📂 Lecture : {CARS_RAW_PATH}")
    df = pd.read_csv(CARS_RAW_PATH)
    print(f"✅ {len(df):,} lignes chargées")

    df_clean = clean_cars(df)

    CARS_CLEAN_PATH.parent.mkdir(parents=True, exist_ok=True)
    df_clean.to_csv(CARS_CLEAN_PATH, index=False)
    print(f"\n💾 Sauvegardé : {CARS_CLEAN_PATH}")
    print(f"📏 Taille : {CARS_CLEAN_PATH.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()

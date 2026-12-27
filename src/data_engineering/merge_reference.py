"""Fusion de cars_clean.csv avec le référentiel vehicules (vehicles_ref)."""

from pathlib import Path
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from src.config import CARS_CLEAN_PATH, DATA_PROCESSED_DIR

VEHICLES_REF_DIR = DATA_PROCESSED_DIR.parent / "raw" / "vehicles_ref"
CARS_ENRICHED_PATH = DATA_PROCESSED_DIR / "cars_enriched.csv"


def load_reference():
    ref_path = VEHICLES_REF_DIR / "modeles-par-marche.csv"
    if not ref_path.exists():
        print(f"⚠️ Référentiel introuvable : {ref_path}")
        return None
    ref = pd.read_csv(ref_path)
    print(f"📚 Référentiel chargé : {len(ref):,} lignes")
    print(f"   Colonnes : {list(ref.columns)}")
    return ref


def build_make_mapping(ref):
    if ref is None or "make" not in ref.columns or "make_key" not in ref.columns:
        return {}
    mapping = {}
    for _, row in ref[["make_key", "make"]].drop_duplicates().iterrows():
        if pd.notna(row["make_key"]) and pd.notna(row["make"]):
            mapping[str(row["make_key"]).lower().strip()] = str(row["make"]).strip()
    print(f"🔑 Mapping marques : {len(mapping)} entrées")
    return mapping


def merge_with_reference(cars, ref):
    log = []

    # 1. Feature engineering
    CURRENT_YEAR = 2026
    cars["vehicle_age"] = CURRENT_YEAR - cars["year"]
    cars["mileage_per_year"] = np.where(
        cars["vehicle_age"] > 0, cars["mileage"] / cars["vehicle_age"], cars["mileage"]
    )
    cars["price_per_year"] = np.where(
        cars["vehicle_age"] > 0, cars["price"] / cars["vehicle_age"], cars["price"]
    )
    log.append("Features créées : vehicle_age, mileage_per_year, price_per_year")

    # 2. Normalisation marques via référentiel
    make_map = build_make_mapping(ref)
    cars["manufacturer_key"] = cars["manufacturer"].str.lower().str.strip()
    if make_map:
        cars["manufacturer_canonical"] = cars["manufacturer_key"].map(make_map).fillna(
            cars["manufacturer"]
        )
        log.append(f"Normalisation marques : {len(make_map)} mappings appliqués")
    else:
        cars["manufacturer_canonical"] = cars["manufacturer"]
        log.append("Mapping marques vide — manufacturer_canonical = manufacturer")

        # 3. Jointure modèle (dédupliquée : 1 seul enregistrement par make_key + model_key)
    if ref is not None and {"make_key", "make", "model"}.issubset(ref.columns):
        ref_small = ref[["make_key", "make", "model"]].drop_duplicates(subset=["make_key", "model"]).copy()
        ref_small.columns = ["manufacturer_key", "manufacturer_canonical_ref", "model_canonical"]
        ref_small["manufacturer_key"] = ref_small["manufacturer_key"].str.lower().str.strip()
        ref_small["model_key"] = ref_small["model_canonical"].str.lower().str.strip()
        ref_small = ref_small.drop_duplicates(subset=["manufacturer_key", "model_key"], keep="first")

        cars["model_key"] = cars["model"].str.lower().str.strip()
        cars = cars.merge(
            ref_small[["manufacturer_key", "model_key", "model_canonical"]],
            on=["manufacturer_key", "model_key"],
            how="left",
        )
        covered = cars["model_canonical"].notna().sum()
        cars["model_canonical"] = cars["model_canonical"].fillna(cars["model"].str.strip())
        log.append(f"Jointure modèle : {covered:,} / {len(cars):,} lignes couvertes")

    # 4. Colonnes finales
    keep_cols = [
        "manufacturer_canonical",
        "model_canonical",
        "year",
        "mileage",
        "engine",
        "transmission",
        "drivetrain",
        "fuel_type",
        "accidents_or_damage",
        "one_owner",
        "personal_use_only",
        "price",
        "vehicle_age",
        "mileage_per_year",
        "price_per_year",
    ]
    keep_cols = [c for c in keep_cols if c in cars.columns]
    cars_out = cars[keep_cols].copy()
    cars_out = cars_out.dropna(subset=["price", "year", "mileage"])

    print("\n".join(f"  - {l}" for l in log))
    print(f"\n📊 Lignes finales : {len(cars_out):,}")
    print(f"📋 Colonnes       : {list(cars_out.columns)}")
    return cars_out


def main():
    print(f"📂 Lecture : {CARS_CLEAN_PATH}")
    cars = pd.read_csv(CARS_CLEAN_PATH)
    print(f"✅ {len(cars):,} lignes chargées\n")

    ref = load_reference()
    cars_enriched = merge_with_reference(cars, ref)

    CARS_ENRICHED_PATH.parent.mkdir(parents=True, exist_ok=True)
    cars_enriched.to_csv(CARS_ENRICHED_PATH, index=False)
    print(f"\n💾 Sauvegardé : {CARS_ENRICHED_PATH}")
    print(f"📏 Taille : {CARS_ENRICHED_PATH.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()

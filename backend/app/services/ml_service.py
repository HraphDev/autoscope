"""Service ML : chargement du modèle XGBoost + inférence."""

from pathlib import Path
import sys

import joblib
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(BASE_DIR))
from src.config import MODELS_DIR

CURRENT_YEAR = 2026

# Champs attendus par le Pipeline entraîné
NUM_FEATURES = [
    "year", "mileage", "vehicle_age", "mileage_per_year",
    "accidents_or_damage", "one_owner", "personal_use_only",
]
CAT_FEATURES = ["manufacturer_canonical", "fuel_type", "transmission", "drivetrain"]

# Bornes de clipping (identiques au training)
CLIP_BOUNDS = {
    "mileage": (0, 300_000),
    "vehicle_age": (0, 30),
    "mileage_per_year": (0, 40_000),
    "year": (1990, 2026),
    "accidents_or_damage": (0, 1),
    "one_owner": (0, 1),
    "personal_use_only": (0, 1),
}


class MLService:
    _instance = None
    _model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def load(self):
        if self._model is None:
            path = MODELS_DIR / "price_model.joblib"
            if not path.exists():
                raise FileNotFoundError(f"Modèle introuvable : {path}")
            self._model = joblib.load(path)
            print(f"✅ Modèle ML chargé depuis {path}")
        return self._model

    def is_ready(self) -> bool:
        return self._model is not None

    def predict(self, payload: dict) -> float:
        model = self.load()

        year = int(payload["year"])
        mileage = float(payload["mileage"])
        vehicle_age = max(CURRENT_YEAR - year, 0)
        mileage_per_year = mileage / max(vehicle_age, 1)

        row = {
            "year": year,
            "mileage": mileage,
            "vehicle_age": vehicle_age,
            "mileage_per_year": mileage_per_year,
            "accidents_or_damage": float(payload.get("accidents_or_damage", 0) or 0),
            "one_owner": float(payload.get("one_owner", 0) or 0),
            "personal_use_only": float(payload.get("personal_use_only", 0) or 0),
            "manufacturer_canonical": str(payload.get("manufacturer", "Unknown")).strip(),
            "model_canonical": str(payload.get("model", "unknown")).strip().lower(),
            "fuel_type": str(payload.get("fuel_type", "Unknown")).strip(),
            "transmission": str(payload.get("transmission", "Unknown")).strip(),
            "drivetrain": str(payload.get("drivetrain", "Unknown")).strip(),
        }

        # Clipping identique au training
        for col, (low, high) in CLIP_BOUNDS.items():
            row[col] = float(np.clip(row[col], low, high))

        df = pd.DataFrame([row])[NUM_FEATURES + CAT_FEATURES + ["model_canonical"]]
        prediction = model.predict(df)[0]
        return float(prediction)


ml_service = MLService()

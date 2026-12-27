"""Entraînement AutoScope : 4 algos comparés + MLflow Tracking + Registry."""

import json
import os
import sys
from pathlib import Path

import joblib
import mlflow
import mlflow.sklearn
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import TargetEncoder
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor
from xgboost import XGBRegressor

BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))
from src.config import DATA_PROCESSED_DIR, MODELS_DIR

MODELS_DIR.mkdir(parents=True, exist_ok=True)

TARGET = "price"
NUM_FEATURES = [
    "year", "mileage", "vehicle_age", "mileage_per_year",
    "accidents_or_damage", "one_owner", "personal_use_only",
]
CAT_FEATURES = ["manufacturer_canonical", "fuel_type", "transmission", "drivetrain"]
MODEL_FEATURE = ["model_canonical"]


def load_data():
    path = DATA_PROCESSED_DIR / "cars_enriched.csv"
    print(f"📂 Chargement {path.name}...")
    df = pd.read_csv(path)
    print(f"✅ {len(df):,} lignes")
    return df


def prepare_xy(df):
    df = df.dropna(subset=[TARGET]).copy()
    df = df[(df[TARGET] > 500) & (df[TARGET] < 200_000)].copy()

    # Clipping ÉTENDU : numérique + binaires
    clip_bounds = {
        "mileage": (0, 300_000),
        "vehicle_age": (0, 30),
        "mileage_per_year": (0, 40_000),
        "year": (1990, 2026),
        "accidents_or_damage": (0, 1),
        "one_owner": (0, 1),
        "personal_use_only": (0, 1),
    }
    for col, (low, high) in clip_bounds.items():
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").clip(lower=low, upper=high)

    # Capping catégories : top 30 + "Other" (moins de collinéarité)
    for col in CAT_FEATURES:
        if col not in df.columns:
            df[col] = "Unknown"
        df[col] = df[col].fillna("Unknown").astype(str).str.strip()
        top = df[col].value_counts().nlargest(30).index
        df[col] = df[col].where(df[col].isin(top), "Other")

    for col in NUM_FEATURES:
        if col not in df.columns:
            df[col] = np.nan
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df["model_canonical"] = df["model_canonical"].fillna("unknown").astype(str).str.lower().str.strip()
    X = df[NUM_FEATURES + CAT_FEATURES + MODEL_FEATURE]
    y = df[TARGET]
    print(f"📊 X: {X.shape} | y: {y.shape}")
    return X, y


def build_preprocessor():
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer([
        ("num", num_pipe, NUM_FEATURES),
        ("cat", cat_pipe, CAT_FEATURES),
        ("model", TargetEncoder(target_type="continuous", random_state=42), MODEL_FEATURE),
    ])


def get_models():
    return {
        "RidgeRegression": Ridge(alpha=10.0),
        "DecisionTreeRegressor": DecisionTreeRegressor(random_state=42, max_depth=12),
        "RandomForestRegressor": RandomForestRegressor(
            n_estimators=200, max_depth=15, n_jobs=-1, random_state=42
        ),
        "XGBRegressor": XGBRegressor(
            n_estimators=300, max_depth=8, learning_rate=0.05,
            subsample=0.8, colsample_bytree=0.8,
            n_jobs=-1, random_state=42, tree_method="hist",
        ),
    }


def setup_mlflow():
    tracking_uri = os.getenv("MLFLOW_TRACKING_URI", "http://localhost:5000")
    mlflow.set_tracking_uri(tracking_uri)
    mlflow.set_experiment("autoscope_price_prediction")
    print(f"🔗 MLflow tracking URI : {tracking_uri}")


def evaluate(y_true, y_pred):
    return {
        "MAE": float(mean_absolute_error(y_true, y_pred)),
        "RMSE": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "R2": float(r2_score(y_true, y_pred)),
    }


def train_all():
    df = load_data()
    X, y = prepare_xy(df)

    if len(X) > 200_000:
        idx = X.sample(200_000, random_state=42).index
        X = X.loc[idx]
        y = y.loc[idx]
        print(f"⚡ Échantillon réduit à {len(X):,} lignes")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    print(f"🧪 train={len(X_train):,} test={len(X_test):,}")

    setup_mlflow()
    results = {}

    for name, model in get_models().items():
        print(f"\n🚀 Entraînement {name}...")
        with mlflow.start_run(run_name=name):
            pipe = Pipeline([("prep", build_preprocessor()), ("model", model)])
            pipe.fit(X_train, y_train)
            preds = pipe.predict(X_test)
            metrics = evaluate(y_test, preds)
            print(f"   MAE={metrics['MAE']:,.0f} | RMSE={metrics['RMSE']:,.0f} | R²={metrics['R2']:.3f}")

            mlflow.log_param("algorithm", name)
            mlflow.log_param("n_train", len(X_train))
            mlflow.log_param("n_test", len(X_test))
            mlflow.log_metrics(metrics)

            model_path = MODELS_DIR / f"price_model_{name}.joblib"
            joblib.dump(pipe, model_path)
            results[name] = {"metrics": metrics, "path": str(model_path)}

    best_name = max(results, key=lambda k: results[k]["metrics"]["R2"])
    best = results[best_name]
    print(f"\n🏆 Meilleur modèle : {best_name}")
    print(f"   R²={best['metrics']['R2']:.3f} | MAE={best['metrics']['MAE']:,.0f}")

    best_path = MODELS_DIR / "price_model.joblib"
    joblib.dump(joblib.load(best["path"]), best_path)
    print(f"✅ Modèle final : {best_path}")

    try:
        with mlflow.start_run(run_name=f"REGISTER_{best_name}"):
            mlflow.log_metrics(best["metrics"])
            mlflow.sklearn.log_model(
                sk_model=joblib.load(best_path),
                artifact_path="model",
                registered_model_name="autoscope_price_model",
            )
            print("📦 Modèle enregistré dans MLflow Registry : autoscope_price_model")
    except Exception as e:
        print(f"⚠️ Registry MLflow indisponible : {e}")

    summary = {k: v["metrics"] for k, v in results.items()}
    summary["best_model"] = best_name
    (MODELS_DIR / "training_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    print("📋 Résumé : models/training_summary.json")


if __name__ == "__main__":
    train_all()

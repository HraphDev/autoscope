import os
from pathlib import Path
from dotenv import load_dotenv

# Charge .env depuis la racine du projet
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# ----- Chemins -----
DATA_RAW_DIR = BASE_DIR / "data" / "raw"
DATA_INTERIM_DIR = BASE_DIR / "data" / "interim"
DATA_PROCESSED_DIR = BASE_DIR / "data" / "processed"
MODELS_DIR = BASE_DIR / "models"

CARS_RAW_PATH = DATA_RAW_DIR / "cars.csv"
CARS_CLEAN_PATH = DATA_PROCESSED_DIR / "cars_clean.csv"
PARTS_CLEAN_PATH = DATA_PROCESSED_DIR / "parts_clean.csv"

# ----- Base de données -----
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "localhost")
POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")
POSTGRES_DB = os.getenv("POSTGRES_DB", "autoscope")
POSTGRES_USER = os.getenv("POSTGRES_USER", "autoscope_user")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "")

DATABASE_URL = (
    f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}"
    f"@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
)

# ----- App -----
APP_ENV = os.getenv("APP_ENV", "development")
API_PORT = int(os.getenv("API_PORT", "8000"))

# ----- ML -----
MODEL_PATH = BASE_DIR / os.getenv("MODEL_PATH", "models/price_model.joblib")

# ----- Constantes métier -----
MIN_VALID_PRICE = 500
MAX_VALID_PRICE = 500_000

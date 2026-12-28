import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline

from src.ml import train


def sample(n=600):
    rng = np.random.default_rng(0)
    df = pd.DataFrame({"year": 2018, "mileage": rng.integers(0, 90000, n), "vehicle_age": 5,
                       "accidents_or_damage": 0, "one_owner": 1, "personal_use_only": 1,
                       "model_canonical": rng.choice(["Corolla", "Supra"], n)})
    df["mileage_per_year"] = df.mileage / 5
    for col in train.CAT_FEATURES:
        df[col] = "a"
    df["price"] = np.where(df.model_canonical == "Supra", 50000, 15000)
    return df


def test_prix_aberrants_exclus():
    df = sample(10)
    df.loc[0, "price"] = 100
    X, y = train.prepare_xy(df)
    assert len(X) == len(y) == 9


def test_le_nom_du_modele_change_le_prix():
    X, y = train.prepare_xy(sample())
    pipe = Pipeline([("prep", train.build_preprocessor()), ("model", Ridge())]).fit(X, y)
    pair = X.iloc[:2].copy()
    pair["model_canonical"] = ["corolla", "supra"]
    corolla, supra = pipe.predict(pair)
    assert supra > corolla + 20000

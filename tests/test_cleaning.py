import pandas as pd

from src.data_engineering.clean_cars import clean_cars


def row(**kw):
    base = dict(manufacturer="toyota ", model="corolla", year=2019, mileage=30000, price=15000,
                engine=None, transmission="Automatic", drivetrain="FWD", fuel_type="Gasoline",
                accidents_or_damage=0, one_owner=1, personal_use_only=1, price_drop=100)
    return {**base, **kw}


def test_doublons_et_valeurs_hors_bornes_supprimes():
    df = pd.DataFrame([row(), row(), row(price=10), row(year=1900), row(mileage=900000)])
    assert len(clean_cars(df)) == 1


def test_fuite_retiree_noms_normalises_valeurs_imputees():
    out = clean_cars(pd.DataFrame([row()]))
    assert "price_drop" not in out.columns
    assert out.loc[0, "manufacturer"] == "Toyota"
    assert out.loc[0, "engine"] == "Unknown"

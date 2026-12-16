"""Tests Pandera pour les 3 datasets AutoScope."""

import pandas as pd
import pytest

from src.data_engineering.validate_schemas import CARS_SCHEMA, validate_cars


def test_cars_schema_valid():
    df = pd.DataFrame({
        "manufacturer": ["Toyota"],
        "model": ["Corolla"],
        "year": [2019],
        "mileage": [60000.0],
        "engine": ["1.8L"],
        "transmission": ["Automatic"],
        "drivetrain": ["FWD"],
        "fuel_type": ["Gasoline"],
        "price": [18500.0],
    })
    df_val, rapport = validate_cars(df)
    assert rapport["valid"] is True


def test_cars_schema_invalid_price_negative():
    df = pd.DataFrame({
        "manufacturer": ["Toyota"],
        "model": ["Corolla"],
        "year": [2019],
        "mileage": [60000.0],
        "engine": ["1.8L"],
        "transmission": ["Automatic"],
        "drivetrain": ["FWD"],
        "fuel_type": ["Gasoline"],
        "price": [-100.0],
    })
    _, rapport = validate_cars(df)
    assert rapport["valid"] is False


def test_cars_schema_invalid_year():
    df = pd.DataFrame({
        "manufacturer": ["Toyota"],
        "model": ["Corolla"],
        "year": [1850],
        "mileage": [60000.0],
        "engine": ["1.8L"],
        "transmission": ["Automatic"],
        "drivetrain": ["FWD"],
        "fuel_type": ["Gasoline"],
        "price": [18500.0],
    })
    _, rapport = validate_cars(df)
    assert rapport["valid"] is False


def test_cars_schema_missing_required():
    df = pd.DataFrame({"manufacturer": ["Toyota"]})
    _, rapport = validate_cars(df)
    assert rapport["valid"] is False

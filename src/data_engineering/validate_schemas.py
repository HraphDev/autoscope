"""Schemas Pandera pour valider les 3 datasets AutoScope."""

import pandera as pa
from pandera import Check, Column, DataFrameSchema


CARS_SCHEMA = DataFrameSchema(
    columns={
        "manufacturer": Column(str, nullable=False, checks=Check.str_length(min_value=1)),
        "model": Column(str, nullable=False, checks=Check.str_length(min_value=1)),
        "year": Column(int, nullable=False, checks=Check.in_range(1950, 2026)),
        "mileage": Column(float, nullable=True, checks=Check.ge(0)),
        "engine": Column(str, nullable=True),
        "transmission": Column(str, nullable=True),
        "drivetrain": Column(str, nullable=True),
        "fuel_type": Column(str, nullable=True),
        "price": Column(float, nullable=False, checks=Check.gt(0)),
    },
    coerce=True,
    strict=False,
)


VEHICLES_REF_SCHEMA = DataFrameSchema(
    columns={
        "make": Column(str, nullable=False),
        "model": Column(str, nullable=False),
        "market": Column(
            str,
            nullable=False,
            checks=Check.isin(["MA", "US", "FR", "CA", "BR", "GB", "JP", "IN", "CN", "ZA", "KE"]),
        ),
    },
    coerce=True,
    strict=False,
)


PARTS_SCHEMA = DataFrameSchema(
    columns={
        "make": Column(str, nullable=True),
        "model": Column(str, nullable=True),
        "mann_number": Column(str, nullable=True),
    },
    coerce=True,
    strict=False,
)


def validate_cars(df):
    """Valide cars.csv et retourne (df_valide, rapport)."""
    try:
        validated = CARS_SCHEMA.validate(df, lazy=True)
        return validated, {"valid": True, "errors": []}
    except pa.errors.SchemaErrors as e:
        return df, {"valid": False, "errors": e.failure_cases.to_dict(orient="records")}

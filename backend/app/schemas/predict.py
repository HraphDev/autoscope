"""Schémas Pydantic pour /predict-price et /good-deal."""

from pydantic import BaseModel, Field


class PredictPriceRequest(BaseModel):
    manufacturer: str = Field(..., min_length=1, examples=["Toyota"])
    model: str = Field(..., min_length=1, examples=["Corolla"])
    year: int = Field(..., ge=1990, le=2026, examples=[2019])
    mileage: float = Field(..., ge=0, le=500_000, examples=[60000])
    fuel_type: str = Field(default="Gasoline", examples=["Gasoline"])
    transmission: str = Field(default="Automatic", examples=["Automatic"])
    drivetrain: str = Field(default="FWD", examples=["FWD"])
    accidents_or_damage: float = Field(default=0.0, ge=0, le=1)
    one_owner: float = Field(default=0.0, ge=0, le=1)
    personal_use_only: float = Field(default=0.0, ge=0, le=1)


class PredictPriceResponse(BaseModel):
    model_config = {"protected_namespaces": ()}

    price_usd: float
    currency: str = "USD"
    model_version: str = "autoscope_price_model"
    source_market: str = "US (Cars.com, april 2023)"
    disclaimer: str = "Estimation à titre indicatif basée sur le marché américain"


class GoodDealRequest(PredictPriceRequest):
    listed_price: float = Field(..., gt=0, examples=[15000])


class GoodDealResponse(BaseModel):
    listed_price: float
    estimated_price: float
    difference_usd: float
    difference_pct: float
    verdict: str  # "good_deal" | "fair" | "overpriced"
    score: int

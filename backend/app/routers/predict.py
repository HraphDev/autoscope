"""Router M1 : /predict-price + /good-deal."""

from fastapi import APIRouter, HTTPException

from backend.app.schemas.predict import (
    GoodDealRequest,
    GoodDealResponse,
    PredictPriceRequest,
    PredictPriceResponse,
)
from backend.app.services.ml_service import ml_service

router = APIRouter(tags=["prediction"])


@router.post("/predict-price", response_model=PredictPriceResponse)
def predict_price(req: PredictPriceRequest):
    try:
        price = ml_service.predict(req.model_dump())
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur prédiction : {e}")

    return PredictPriceResponse(price_usd=round(price, 2))


@router.post("/good-deal", response_model=GoodDealResponse)
def good_deal(req: GoodDealRequest):
    try:
        estimated = ml_service.predict(req.model_dump())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur prédiction : {e}")

    diff = estimated - req.listed_price
    diff_pct = (diff / estimated) * 100 if estimated > 0 else 0

    if diff_pct >= 15:
        verdict, score = "good_deal", 90
    elif diff_pct >= 5:
        verdict, score = "fair", 60
    elif diff_pct >= -5:
        verdict, score = "fair", 50
    else:
        verdict, score = "overpriced", 20

    return GoodDealResponse(
        listed_price=req.listed_price,
        estimated_price=round(estimated, 2),
        difference_usd=round(diff, 2),
        difference_pct=round(diff_pct, 2),
        verdict=verdict,
        score=score,
    )

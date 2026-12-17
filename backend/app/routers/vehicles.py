"""Router /vehicles — listes dynamiques du référentiel (Maroc + autres)."""

from fastapi import APIRouter, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["vehicles-reference"])


@router.get("/vehicles/makes")
def list_makes(market: str = Query("MA", description="Code marché (MA=Maroc)")):
    rows = query_df(
        "SELECT make, COUNT(DISTINCT model)::int AS n_modeles "
        "FROM vehicles_ref WHERE market = :m GROUP BY make ORDER BY n_modeles DESC",
        {"m": market},
    )
    return {"market": market, "count": len(rows), "makes": rows}


@router.get("/vehicles/models")
def list_models(
    market: str = Query("MA"),
    make: str = Query(..., description="Marque (ex: renault)"),
):
    rows = query_df(
        "SELECT model, MIN(first_observed_model_year) AS year_min, "
        "MAX(last_observed_model_year) AS year_max "
        "FROM vehicles_ref WHERE market = :m AND LOWER(make_key) = LOWER(:mk) "
        "GROUP BY model ORDER BY model",
        {"m": market, "mk": make},
    )
    return {"market": market, "make": make, "count": len(rows), "models": rows}

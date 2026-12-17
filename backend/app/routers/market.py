"""Router /market — statistiques + prix médian."""

from typing import Optional

from fastapi import APIRouter, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["market"])


@router.get("/market/statistics")
def statistics():
    totals = query_df(
        "SELECT COUNT(*)::int AS total_cars, "
        "ROUND(AVG(price), 0)::float AS avg_price, "
        "ROUND(AVG(mileage), 0)::float AS avg_mileage, "
        "COUNT(DISTINCT manufacturer_canonical)::int AS makes_count FROM cars"
    )
    makes_ma = query_df(
        "SELECT COUNT(DISTINCT make)::int AS makes_ma FROM vehicles_ref WHERE market = 'MA'"
    )
    return {"cars": totals[0] if totals else {}, "vehicles_ref_maroc": makes_ma[0] if makes_ma else {}}


@router.get("/market/median-price")
def median_price(make: Optional[str] = Query(None)):
    if make:
        rows = query_df(
            "SELECT manufacturer_canonical, ROUND(AVG(price), 0)::float AS prix_moyen, COUNT(*)::int AS n "
            "FROM cars WHERE LOWER(manufacturer_canonical) = LOWER(:make) GROUP BY manufacturer_canonical",
            {"make": make},
        )
    else:
        rows = query_df(
            "SELECT manufacturer_canonical, ROUND(AVG(price), 0)::float AS prix_moyen, COUNT(*)::int AS n "
            "FROM cars GROUP BY manufacturer_canonical ORDER BY prix_moyen DESC LIMIT 20"
        )
    return {"results": rows}

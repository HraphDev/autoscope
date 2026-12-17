"""Router /recommendations — filtres budget/année/km + ranking."""

from typing import Optional

from fastapi import APIRouter, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["recommendations"])


@router.get("/recommendations")
def recommend(
    budget: Optional[float] = Query(None, ge=0),
    make: Optional[str] = None,
    year_min: Optional[int] = Query(None, ge=1990, le=2026),
    mileage_max: Optional[float] = Query(None, ge=0),
    fuel_type: Optional[str] = None,
    transmission: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
):
    where, params = [], {"limit": limit}
    if budget is not None:
        where.append("price <= :budget")
        params["budget"] = budget
    if make:
        where.append("LOWER(manufacturer_canonical) = LOWER(:make)")
        params["make"] = make
    if year_min is not None:
        where.append("year >= :year_min")
        params["year_min"] = year_min
    if mileage_max is not None:
        where.append("mileage <= :mileage_max")
        params["mileage_max"] = mileage_max
    if fuel_type:
        where.append("LOWER(fuel_type) = LOWER(:fuel_type)")
        params["fuel_type"] = fuel_type
    if transmission:
        where.append("LOWER(transmission) LIKE LOWER(:transmission)")
        params["transmission"] = f"%{transmission}%"
    sql = "SELECT * FROM cars"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY price ASC, year DESC, mileage ASC LIMIT :limit"
    rows = query_df(sql, params)
    return {"count": len(rows), "results": rows}

"""Router /cars — recherche et filtre dynamique SQL."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["cars"])


@router.get("/cars")
def list_cars(
    make: Optional[str] = Query(None, description="Fabricant (ex: Toyota)"),
    model: Optional[str] = Query(None, description="Modèle (ex: Corolla)"),
    year_min: Optional[int] = Query(None, ge=1990, le=2026),
    year_max: Optional[int] = Query(None, ge=1990, le=2026),
    price_min: Optional[float] = Query(None, ge=0),
    price_max: Optional[float] = Query(None, ge=0),
    mileage_max: Optional[float] = Query(None, ge=0),
    fuel_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=500),
):
    where, params = [], {"limit": limit}
    if make:
        where.append("LOWER(manufacturer_canonical) = LOWER(:make)")
        params["make"] = make
    if model:
        where.append("LOWER(model_canonical) LIKE LOWER(:model)")
        params["model"] = f"%{model}%"
    if year_min is not None:
        where.append("year >= :year_min")
        params["year_min"] = year_min
    if year_max is not None:
        where.append("year <= :year_max")
        params["year_max"] = year_max
    if price_min is not None:
        where.append("price >= :price_min")
        params["price_min"] = price_min
    if price_max is not None:
        where.append("price <= :price_max")
        params["price_max"] = price_max
    if mileage_max is not None:
        where.append("mileage <= :mileage_max")
        params["mileage_max"] = mileage_max
    if fuel_type:
        where.append("LOWER(fuel_type) = LOWER(:fuel_type)")
        params["fuel_type"] = fuel_type
    sql = "SELECT * FROM cars"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY price ASC LIMIT :limit"
    rows = query_df(sql, params)
    return {"count": len(rows), "results": rows}


@router.get("/cars/{car_id}")
def get_car(car_id: int):
    rows = query_df("SELECT * FROM cars WHERE car_id = :id", {"id": car_id})
    if not rows:
        raise HTTPException(status_code=404, detail="Voiture introuvable")
    return rows[0]

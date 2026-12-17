"""Router /parts — search + compatibility dynamiques."""

from typing import Optional

from fastapi import APIRouter, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["parts"])


@router.get("/parts/search")
def search_parts(
    q: Optional[str] = Query(None, description="Mot-clé (nom, marque, référence)"),
    brand: Optional[str] = None,
    limit: int = Query(30, ge=1, le=200),
):
    where, params = [], {"limit": limit}
    if q:
        where.append(
            "(LOWER(title) LIKE LOWER(:q) OR LOWER(brand) LIKE LOWER(:q) "
            "OR LOWER(oe_number) LIKE LOWER(:q) OR LOWER(manufacturer_number) LIKE LOWER(:q))"
        )
        params["q"] = f"%{q}%"
    if brand:
        where.append("LOWER(brand) = LOWER(:brand)")
        params["brand"] = brand
    sql = "SELECT * FROM catalog_parts"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " LIMIT :limit"
    rows = query_df(sql, params)
    return {"count": len(rows), "results": rows}


@router.get("/parts/compatibility")
def compatibility(
    make: str = Query(...),
    model: str = Query(...),
    year: int = Query(..., ge=1980, le=2030),
    filter_type: Optional[str] = None,
    limit: int = Query(30, ge=1, le=200),
):
    where = ["LOWER(make) = LOWER(:make)", "LOWER(model) LIKE LOWER(:model)"]
    params = {"make": make, "model": f"%{model}%", "year": year, "limit": limit}
    if filter_type:
        where.append("LOWER(filter_type) = LOWER(:filter_type)")
        params["filter_type"] = filter_type
    sql = (
        "SELECT make, model, filter_type, mann_number, production_window, engine_description "
        "FROM part_fitment WHERE " + " AND ".join(where) + " LIMIT :limit"
    )
    rows = query_df(sql, params)
    return {"vehicle": {"make": make, "model": model, "year": year}, "count": len(rows), "parts": rows}

"""Router /parts — recherche unifiée catalog_parts + part_fitment (avec normalisation)."""

from typing import Optional
from fastapi import APIRouter, Query
from backend.app.services.db_service import query_df

router = APIRouter(tags=["parts"])


@router.get("/parts/search")
def search_parts(
    q: Optional[str] = Query(None, description="Mot-clé (nom, marque, référence, véhicule)"),
    brand: Optional[str] = None,
    limit: int = Query(30, ge=1, le=200),
):
    """
    Recherche multi-source avec normalisation :
    - catalog_parts (catalogue vendeur)
    - part_fitment (filtres MANN — 25 923 lignes)

    Normalisations appliquées à `q` :
    - 'oil filter' -> 'oil_filter' (pour matcher filter_type)
    - 'oil' -> matche 'oil_filter' via LIKE
    - 'BMW', 'toyota' -> insensible à la casse
    - 'MANN' -> traité comme un filtre (renvoie tous les filtres MANN)
    """
    results = []
    q_clean = (q or "").strip().lower()
    # Normalisation : 'oil filter' -> 'oil_filter'
    q_underscore = q_clean.replace(" ", "_")
    q_space = q_clean.replace("_", " ")

    # ── 1) catalog_parts ──
    cat_where, cat_params = [], {"limit": limit}
    if q:
        cat_where.append(
            "(LOWER(COALESCE(title,'')) LIKE LOWER(:q1) "
            "OR LOWER(COALESCE(brand,'')) LIKE LOWER(:q2) "
            "OR LOWER(COALESCE(oe_number,'')) LIKE LOWER(:q3) "
            "OR LOWER(COALESCE(manufacturer_number,'')) LIKE LOWER(:q4) "
            "OR LOWER(COALESCE(catalog_number,'')) LIKE LOWER(:q5))"
        )
        cat_params["q1"] = f"%{q_clean}%"
        cat_params["q2"] = f"%{q_clean}%"
        cat_params["q3"] = f"%{q_clean}%"
        cat_params["q4"] = f"%{q_clean}%"
        cat_params["q5"] = f"%{q_clean}%"
    if brand:
        cat_where.append("LOWER(brand) = LOWER(:brand)")
        cat_params["brand"] = brand

    cat_sql = "SELECT * FROM catalog_parts"
    if cat_where:
        cat_sql += " WHERE " + " AND ".join(cat_where)
    cat_sql += " LIMIT :limit"

    try:
        cat_rows = query_df(cat_sql, cat_params)
        for r in cat_rows:
            r["kind"] = "catalog"
            if not r.get("title"):
                r["title"] = "Pièce catalogue"
        results.extend(cat_rows)
    except Exception as e:
        print(f"⚠️ catalog_parts err: {e}")

    # ── 2) part_fitment (filtres MANN) ──
    if q:
        # Cas spécial : "mann" -> renvoyer tous les filtres (car c'est la marque du dataset)
        is_mann_keyword = q_clean in ("mann", "filtre", "filter", "filtres", "filters")

        if is_mann_keyword:
            fit_sql = """
                SELECT make AS vehicle_make, model AS vehicle_model, filter_type,
                       mann_number, production_window, engine_description
                FROM part_fitment
                LIMIT :limit
            """
            fit_params = {"limit": limit}
        else:
            fit_sql = """
                SELECT make AS vehicle_make, model AS vehicle_model, filter_type,
                       mann_number, production_window, engine_description
                FROM part_fitment
                WHERE LOWER(COALESCE(make,''))        LIKE LOWER(:q1)
                   OR LOWER(COALESCE(model,''))       LIKE LOWER(:q2)
                   OR LOWER(COALESCE(filter_type,'')) LIKE LOWER(:q3)
                   OR LOWER(COALESCE(mann_number,'')) LIKE LOWER(:q4)
                   OR LOWER(COALESCE(engine_description,'')) LIKE LOWER(:q5)
                LIMIT :limit
            """
            fit_params = {
                "q1": f"%{q_clean}%",
                "q2": f"%{q_clean}%",
                "q3": f"%{q_underscore}%",  # 'oil filter' -> 'oil_filter'
                "q4": f"%{q_space}%",       # 'w_712' -> 'w 712'
                "q5": f"%{q_clean}%",
                "limit": limit,
            }

        try:
            fit_rows = query_df(fit_sql, fit_params)
            for r in fit_rows:
                ft = (r.get("filter_type") or "pièce").replace("_", " ").title()
                vm = f"{r.get('vehicle_make') or ''} {r.get('vehicle_model') or ''}".strip()
                r["title"] = f"{ft} — {vm}" if vm else ft
                r["brand"] = "MANN"
                r["oe_number"] = r.get("mann_number")
                r["kind"] = "fitment"
            results.extend(fit_rows)
        except Exception as e:
            print(f"⚠️ part_fitment err: {e}")

    # ── 3) Tri : fitment d'abord, catalog ensuite ──
    results.sort(key=lambda x: (0 if x.get("kind") == "fitment" else 1, x.get("title") or ""))

    return {
        "count": len(results[:limit]),
        "total_matches": len(results),
        "query": q,
        "results": results[:limit],
    }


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
    return {
        "vehicle": {"make": make, "model": model, "year": year},
        "count": len(rows),
        "parts": rows,
    }

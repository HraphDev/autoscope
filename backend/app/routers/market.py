"""Router /market — statistiques, prix médian et dashboard agrégé dynamique."""

from typing import Optional

from fastapi import APIRouter, Query

from backend.app.services.db_service import query_df

router = APIRouter(tags=["market"])


@router.get("/market/statistics")
def statistics():
    totals = query_df(
        "SELECT COUNT(*)::int AS total_cars, "
        "ROUND(AVG(price)::numeric, 0)::float AS avg_price, "
        "ROUND(AVG(mileage)::numeric, 0)::float AS avg_mileage, "
        "COUNT(DISTINCT manufacturer_canonical)::int AS makes_count "
        "FROM cars"
    )
    makes_ma = query_df(
        "SELECT COUNT(DISTINCT make)::int AS makes_ma FROM vehicles_ref WHERE market = 'MA'"
    )
    return {
        "cars": totals[0] if totals else {},
        "vehicles_ref_maroc": makes_ma[0] if makes_ma else {},
    }


@router.get("/market/median-price")
def median_price(make: Optional[str] = Query(None)):
    if make:
        rows = query_df(
            "SELECT manufacturer_canonical, "
            "ROUND(AVG(price)::numeric, 0)::float AS prix_moyen, "
            "COUNT(*)::int AS n "
            "FROM cars WHERE LOWER(manufacturer_canonical) = LOWER(:make) "
            "GROUP BY manufacturer_canonical",
            {"make": make},
        )
    else:
        rows = query_df(
            "SELECT manufacturer_canonical, "
            "ROUND(AVG(price)::numeric, 0)::float AS prix_moyen, "
            "COUNT(*)::int AS n "
            "FROM cars GROUP BY manufacturer_canonical "
            "ORDER BY prix_moyen DESC LIMIT 20"
        )
    return {"results": rows}


@router.get("/market/dashboard")
def dashboard():
    """Agrégations complètes pour le Dashboard dynamique AutoScope."""

    # 1) KPIs globaux
    kpi = query_df(
        "SELECT "
        "  COUNT(*)::int AS total_cars, "
        "  ROUND(AVG(price)::numeric, 0)::float AS avg_price, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::numeric, 0)::float AS median_price, "
        "  ROUND(AVG(mileage)::numeric, 0)::float AS avg_mileage, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY mileage))::numeric, 0)::float AS median_mileage, "
        "  COUNT(DISTINCT manufacturer_canonical)::int AS makes_us "
        "FROM cars"
    )[0]

    ma_makes = query_df(
        "SELECT COUNT(DISTINCT make)::int AS makes_ma FROM vehicles_ref WHERE market = 'MA'"
    )[0]

    parts_total = query_df(
        "SELECT COUNT(*)::int AS fitments FROM part_fitment"
    )[0]

    # 2) Historique par année
    by_year = query_df(
        "SELECT year, COUNT(*)::int AS count, "
        "  ROUND(AVG(price)::numeric, 0)::float AS avg_price, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::numeric, 0)::float AS median_price "
        "FROM cars WHERE year BETWEEN 2000 AND 2025 "
        "GROUP BY year ORDER BY year ASC"
    )

    # 3) Top 12 marques US
    top_makes_us = query_df(
        "SELECT manufacturer_canonical AS make, COUNT(*)::int AS count, "
        "  ROUND(AVG(price)::numeric, 0)::float AS avg_price, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::numeric, 0)::float AS median_price "
        "FROM cars GROUP BY manufacturer_canonical ORDER BY count DESC LIMIT 12"
    )

    # 4) Top 12 marques Maroc
    top_makes_ma = query_df(
        "SELECT make, COUNT(DISTINCT model)::int AS n_modeles "
        "FROM vehicles_ref WHERE market = 'MA' "
        "GROUP BY make ORDER BY n_modeles DESC LIMIT 12"
    )

    # 5) Répartition carburant
    fuel_dist = query_df(
        "SELECT COALESCE(NULLIF(fuel_type, ''), 'Unknown') AS fuel, COUNT(*)::int AS count "
        "FROM cars GROUP BY 1 ORDER BY count DESC LIMIT 7"
    )

    # 6) Kilométrage
    mileage_dist = query_df(
        "SELECT bucket, COUNT(*)::int AS count FROM ("
        "  SELECT CASE "
        "    WHEN mileage < 20000 THEN '0-20k' "
        "    WHEN mileage < 50000 THEN '20-50k' "
        "    WHEN mileage < 100000 THEN '50-100k' "
        "    WHEN mileage < 200000 THEN '100-200k' "
        "    ELSE '200k+' END AS bucket "
        "  FROM cars"
        ") t GROUP BY bucket ORDER BY "
        "CASE bucket WHEN '0-20k' THEN 1 WHEN '20-50k' THEN 2 WHEN '50-100k' THEN 3 WHEN '100-200k' THEN 4 ELSE 5 END"
    )

    # 7) Pièces MANN
    parts_dist = query_df(
        "SELECT filter_type, COUNT(*)::int AS count "
        "FROM part_fitment GROUP BY filter_type ORDER BY count DESC"
    )

    # 8) Spotlight véhicules récents
    spotlight_cars = query_df(
        "SELECT car_id, manufacturer_canonical, model_canonical, year, mileage, "
        "       fuel_type, transmission, price "
        "FROM cars WHERE year >= 2020 AND price BETWEEN 12000 AND 90000 "
        "ORDER BY price DESC, mileage ASC LIMIT 6"
    )

    # 9) Transmission
    trans_dist = query_df(
        "SELECT transmission, COUNT(*)::int AS count "
        "FROM cars WHERE transmission IS NOT NULL AND transmission <> 'Unknown' "
        "GROUP BY transmission ORDER BY count DESC LIMIT 5"
    )

    # ======================================================
    # NOUVELLES SECTIONS POUR REMPLIR LE VIDE À DROITE
    # ======================================================

    # 10) Top 8 modèles les plus annoncés
    top_models = query_df(
        "SELECT model_canonical AS model, manufacturer_canonical AS make, "
        "       COUNT(*)::int AS count, "
        "       ROUND(AVG(price)::numeric, 0)::float AS avg_price "
        "FROM cars WHERE model_canonical IS NOT NULL AND model_canonical <> 'Unknown' "
        "GROUP BY model_canonical, manufacturer_canonical "
        "ORDER BY count DESC LIMIT 8"
    )

    # 11) Prix moyen par décennie
       # 11) Prix moyen par décennie — ORDER BY alias direct (pas de CASE sur alias)
    price_by_decade = query_df(
        "SELECT "
        "  CASE "
        "    WHEN year < 2000 THEN '1990s' "
        "    WHEN year < 2010 THEN '2000s' "
        "    WHEN year < 2020 THEN '2010s' "
        "    ELSE '2020s' END AS decade, "
        "  COUNT(*)::int AS count, "
        "  ROUND(AVG(price)::numeric, 0)::float AS avg_price, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::numeric, 0)::float AS median_price "
        "FROM cars GROUP BY 1 "
        "ORDER BY decade"
    )

    # 12) Distribution propriétaires / usage
    owner_distribution = query_df(
        "SELECT "
        "  COUNT(*) FILTER (WHERE one_owner = 1)::int AS one_owner, "
        "  COUNT(*) FILTER (WHERE one_owner = 0)::int AS multi_owner, "
        "  COUNT(*) FILTER (WHERE personal_use_only = 1)::int AS personal_use, "
        "  COUNT(*) FILTER (WHERE accidents_or_damage = 1)::int AS with_accident, "
        "  COUNT(*) FILTER (WHERE accidents_or_damage = 0)::int AS clean_history "
        "FROM cars"
    )[0]

    # 13) Top marques électriques / hybrides
    ev_hybrid_makes = query_df(
        "SELECT manufacturer_canonical AS make, COUNT(*)::int AS count, "
        "  ROUND(AVG(price)::numeric, 0)::float AS avg_price "
        "FROM cars WHERE LOWER(fuel_type) IN ('electric', 'hybrid') "
        "GROUP BY manufacturer_canonical ORDER BY count DESC LIMIT 8"
    )

    # 14) Prix médian par état (accident vs clean)
    condition_price = query_df(
        "SELECT "
        "  CASE WHEN accidents_or_damage = 1 THEN 'Avec accident' ELSE 'Sans accident' END AS label, "
        "  COUNT(*)::int AS count, "
        "  ROUND((PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::numeric, 0)::float AS median_price "
        "FROM cars WHERE accidents_or_damage IS NOT NULL "
        "GROUP BY 1"
    )

    return {
        "kpis": {
            **kpi,
            "makes_ma": ma_makes["makes_ma"],
            "fitments_total": parts_total["fitments"],
        },
        "by_year": by_year,
        "top_makes_us": top_makes_us,
        "top_makes_ma": top_makes_ma,
        "fuel_distribution": fuel_dist,
        "mileage_distribution": mileage_dist,
        "parts_distribution": parts_dist,
        "transmission_distribution": trans_dist,
        "spotlight_cars": spotlight_cars,
        "top_models": top_models,
        "price_by_decade": price_by_decade,
        "owner_distribution": owner_distribution,
        "ev_hybrid_makes": ev_hybrid_makes,
        "condition_price": condition_price,
    }

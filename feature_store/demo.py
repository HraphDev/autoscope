"""Feast : statistiques de prix par voiture (préparation, enregistrement, lecture en ligne)."""
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
from feast import Entity, FeatureStore, FeatureView, Field, FileSource
from feast.types import Float64, Int64
from feast.value_type import ValueType

HERE = Path(__file__).resolve().parent
(HERE / "data").mkdir(exist_ok=True)

df = pd.read_csv(HERE.parent / "data/processed/cars_enriched.csv",
                 usecols=["manufacturer_canonical", "model_canonical", "price", "mileage"])
df["car_key"] = (df.manufacturer_canonical + " " + df.model_canonical).str.lower()
stats = df.groupby("car_key", as_index=False).agg(
    median_price=("price", "median"), avg_mileage=("mileage", "mean"), listings=("price", "size"))
stats["event_timestamp"] = datetime.now(timezone.utc) - timedelta(minutes=1)
stats.to_parquet(HERE / "data/car_stats.parquet", index=False)

car = Entity(name="car", join_keys=["car_key"], value_type=ValueType.STRING)
view = FeatureView(
    name="car_stats", entities=[car], ttl=timedelta(days=3650),
    schema=[Field(name="median_price", dtype=Float64), Field(name="avg_mileage", dtype=Float64),
            Field(name="listings", dtype=Int64)],
    source=FileSource(path=str(HERE / "data/car_stats.parquet"), timestamp_field="event_timestamp"))

store = FeatureStore(repo_path=str(HERE))
store.apply([car, view])
store.materialize_incremental(end_date=datetime.now(timezone.utc))

top = stats.nlargest(3, "listings").car_key
result = store.get_online_features(
    features=["car_stats:median_price", "car_stats:avg_mileage", "car_stats:listings"],
    entity_rows=[{"car_key": k} for k in top]).to_df()
print(result.to_string(index=False))

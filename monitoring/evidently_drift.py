"""Rapport de dérive des données (simulation : annonces anciennes contre récentes)."""
from pathlib import Path

import pandas as pd
from evidently import Report
from evidently.presets import DataDriftPreset

COLS = ["year", "mileage", "price", "fuel_type", "transmission", "drivetrain"]
df = pd.read_csv("data/processed/cars_enriched.csv", usecols=COLS)
reference = df[df.year < 2021]
current = df[df.year >= 2021]
reference = reference.sample(min(len(reference), 5000), random_state=42)
current = current.sample(min(len(current), 5000), random_state=42)

result = Report([DataDriftPreset()]).run(current_data=current, reference_data=reference)
Path("docs").mkdir(exist_ok=True)
result.save_html("docs/drift_report.html")
print("Rapport : docs/drift_report.html")

from __future__ import annotations

import argparse
from contextlib import closing
import csv
from pathlib import Path

from vehicle_core import HOME, connect
from vehicle_data import DATASETS, VPIC_MAKES, run_datasets, run_fipe, run_vpic
from vehicle_web import SITES, run_sites


def safe_cell(value):
    if isinstance(value, str) and value.lstrip()[:1] in ("=", "+", "-", "@"):
        return "'" + value
    return value


def export(db, target):
    target.mkdir(parents=True, exist_ok=True)
    files = {
        "marques-par-marche.csv": "SELECT * FROM makes ORDER BY region,market,make_key",
        "modeles-par-marche.csv": "SELECT * FROM models ORDER BY region,market,make_key,model_key",
        "observations-vehicules.csv": "SELECT * FROM observations ORDER BY region,market,make_key,model_key,model_year",
        "sources-vehicules.csv": "SELECT * FROM sources ORDER BY region,market,source",
    }
    for filename, query in files.items():
        rows = db.execute(query)
        with (target / filename).open("w", newline="", encoding="utf-8-sig") as handle:
            writer = csv.writer(handle)
            writer.writerow([item[0] for item in rows.description])
            writer.writerows(tuple(safe_cell(value) for value in row) for row in rows)
        print(target / filename)


def stats(db):
    for label, query in (
        ("model_labels", "SELECT count(*) FROM models"),
        ("observations", "SELECT count(*) FROM observations"),
        ("markets", "SELECT count(DISTINCT market) FROM observations"),
        ("sources", "SELECT count(DISTINCT source) FROM observations"),
        ("sources_by_market", "SELECT region,market,count(*),count(DISTINCT make_key) FROM models GROUP BY 1,2"),
        ("rows_by_source", "SELECT source,count(*),count(DISTINCT make_key) FROM observations GROUP BY 1"),
    ):
        print(label)
        for row in db.execute(query):
            print("  " + "\t".join(map(str, row)))


def main():
    cli = argparse.ArgumentParser(description="Build a four-market car makes and models database")
    cli.add_argument("--db", type=Path, default=HOME / "vehicules.sqlite")
    cli.add_argument("--cache", type=Path, default=HOME / "cache")
    cli.add_argument("--refresh", action="store_true", help="Refresh already cached downloads")
    command = cli.add_subparsers(dest="command", required=True)
    scrape = command.add_parser("scrape")
    scrape.add_argument("--sites", nargs="+", choices=SITES, default=tuple(SITES))
    scrape.add_argument("--ma-brands", type=int, choices=range(1, 101), default=63)
    data = command.add_parser("datasets")
    data.add_argument("--sources", nargs="+", choices=DATASETS, default=DATASETS)
    fipe = command.add_parser("fipe")
    fipe.add_argument("--brands", type=int, choices=range(1, 151), default=120)
    vpic = command.add_parser("vpic")
    vpic.add_argument("--year", type=int, choices=range(1995, 2100), default=2026)
    vpic.add_argument("--makes", nargs="+", default=VPIC_MAKES)
    all_cmd = command.add_parser("bootstrap")
    all_cmd.add_argument("--ma-brands", type=int, choices=range(1, 101), default=63)
    exports = command.add_parser("export")
    exports.add_argument("directory", type=Path)
    command.add_parser("stats")
    args = cli.parse_args()
    with closing(connect(args.db)) as db:
        if args.command in ("bootstrap", "datasets"):
            run_datasets(db, args.cache, getattr(args, "sources", DATASETS), args.refresh)
        if args.command in ("bootstrap", "fipe"):
            run_fipe(db, args.cache, args.refresh, getattr(args, "brands", 120))
        if args.command in ("bootstrap", "vpic"):
            run_vpic(db, args.cache, getattr(args, "year", 2026), getattr(args, "makes", VPIC_MAKES), args.refresh)
        if args.command in ("bootstrap", "scrape"):
            run_sites(db, getattr(args, "sites", tuple(SITES)), args.ma_brands)
        if args.command == "stats":
            stats(db)
        if args.command == "export":
            export(db, args.directory)


if __name__ == "__main__":
    main()

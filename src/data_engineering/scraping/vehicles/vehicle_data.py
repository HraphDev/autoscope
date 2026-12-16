from __future__ import annotations

import json
import re
from time import sleep
from urllib.error import HTTPError
from urllib.parse import quote, urlencode, urljoin

from openpyxl import load_workbook
from scrapling import Selector

from vehicle_core import INVALID, Vehicle, cached, clean, csv_rows, key, make_name, persist, register, report, text_from, without_make, year_of

UK_HOME = "https://www.gov.uk/government/statistical-data-sets/vehicle-licensing-statistics-data-files"
UK_FILE = "https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv"
FR_HOME = "https://www.data.gouv.fr/datasets/ademe-car-labelling"
FR_FILE = "https://data.ademe.fr/data-fair/api/v1/datasets/ademe-car-labelling/raw"
CA_ID = "98f1a129-f628-4ce4-b24d-6f16bf24dd64"
CA_HOME = f"https://open.canada.ca/data/en/dataset/{CA_ID}"
CA_META = f"https://open.canada.ca/data/api/3/action/package_show?id={CA_ID}"
EPA_HOME = "https://www.epa.gov/compliance-and-fuel-economy-data/data-cars-used-testing-fuel-economy"
JP_HOME = "https://www.mlit.go.jp/jidosha/jidosha_tk10_000050.html"
FIPE_API = "https://fipe.parallelum.com.br/api/v2"
VPIC_API = "https://vpic.nhtsa.dot.gov/api/vehicles/"
SOURCES = {
    "dft": ("GB", "UK DfT / DVLA licensing statistics", "CSV", UK_HOME, "Open Government Licence v3.0",
            "Passenger cars with a nonzero licensed or SORN count in at least one reported quarter. Observed quarter, no model years."),
    "ademe": ("FR", "ADEME Car Labelling", "CSV", FR_HOME, "Etalab Open Licence 2.0",
              "New vehicles in the French car-labeling dataset. Generic labels, descriptions, fuel and powertrain."),
    "nrcan": ("CA", "Natural Resources Canada Fuel Consumption Ratings", "CSV", CA_HOME,
              "Open Government Licence – Canada",
              "Published Canadian vehicle ratings, model years 1995–2026, including the BEV and PHEV supplements."),
    "epa": ("US", "US EPA Test Car List", "XLSX", EPA_HOME, "US federal public data",
            "Light-duty fuel economy test listings from 2018–2027 model years. Conditional on publication and test scope."),
    "mlit": ("JP", "Japan MLIT Fuel Economy List", "XLSX", JP_HOME, "Public government tables. Source attribution retained.",
             "Passenger gasoline, kei, diesel and imported test tables for the March 2026 edition. Japanese names and type codes."),
    "fipe": ("BR", "FIPE via Parallelum", "Public API", "https://fipe.api.br/docs/comece-aqui",
             "Free unauthenticated API within quota. Publisher terms apply.",
             "Car makes and published model/version labels in the selected reference month. No model-year enumeration."),
    "vpic": ("US", "NHTSA vPIC", "Public API", "https://vpic.nhtsa.dot.gov/api/",
             "Free public API, without credentials.",
             "Passenger-car model lookups for an explicit sample of manufacturers and year. Does not certify retail market coverage."),
}
MLIT_FILES = {
    "jp-regular.xlsx": ("001986923", "Gasoline passenger cars / regular"),
    "jp-kei.xlsx": ("001986940", "Kei passenger cars"),
    "jp-imports.xlsx": ("001986950", "Imported passenger cars / gasoline"),
    "jp-diesel.xlsx": ("001986958", "Diesel passenger cars"),
    "jp-diesel-imports.xlsx": ("001986962", "Imported passenger cars / diesel"),
}
VPIC_MAKES = ("Toyota", "Honda", "Ford", "Chevrolet", "Nissan", "Hyundai", "Kia", "Mazda",
              "Subaru", "Volkswagen", "BMW", "Mercedes-Benz", "Lexus", "Acura", "Volvo", "Audi",
              "Tesla", "Polestar", "Lucid", "Genesis")


def source_meta(db, source):
    market, display, method, home, rights, coverage = SOURCES[source]
    register(db, source, market, display, method, home, rights, coverage)
    return market


def uk_rows(path, url):
    for n, row in enumerate(csv_rows(path), start=2):
        if row.get("BodyType") != "Cars":
            continue
        make = row.get("Make", "")
        generic = clean(row.get("GenModel"))
        model_raw = clean(row.get("Model"))
        if key(generic) in INVALID:
            label, kind = model_raw, "variant_as_model"
        else:
            label, kind = without_make(generic, make), "model_family"
        latest = next((period for period, value in row.items() if period
                       and re.fullmatch(r"20\d{2} Q[1-4]", period)
                       and value and value.isdigit() and int(value) > 0), "")
        if latest:
            yield Vehicle(make, label, url, label_type=kind, variant=model_raw,
                          market_type=row["BodyType"],
                          fuel=row.get("Fuel", ""), observed_period=latest, evidence_locator=f"CSV row {n}")


def french_rows(path, url):
    for n, row in enumerate(csv_rows(path, delimiter=";"), start=2):
        generic = clean(row.get("Libellé modèle"))
        label = generic if key(generic) not in INVALID else clean(row.get("Modèle"))
        cc = clean(row.get("Cylindrée"))
        yield Vehicle(row.get("Marque", ""), label, url,
                      label_type="model_family" if label == generic else "variant_as_model",
                      variant=row.get("Description Commerciale") or row.get("Modèle", ""),
                      market_type=row.get("Carrosserie", ""), fuel=row.get("Energie", ""),
                      engine=f"{cc} cm³" if cc.isdigit() and int(cc) > 0 else "",
                      transmission=row.get("Type de boite", ""), evidence_locator=f"CSV row {n}")


def ca_rows(path, url):
    try:
        path.read_bytes().decode("utf-8-sig")
        encoding = "utf-8-sig"
    except UnicodeDecodeError:
        encoding = "cp1252"
    for n, row in enumerate(csv_rows(path, encoding=encoding), start=2):
        year = year_of(row.get("Model year"))
        if not year:
            continue
        engine = clean(row.get("Engine size (L)"))
        cyl = clean(row.get("Cylinders"))
        motor = clean(row.get("Motor (kW)"))
        attrs = [f"{engine} L" if engine else "", f"{cyl} cyl" if cyl else "", f"{motor} kW electric motor" if motor else ""]
        fuels = [row.get("Fuel type"), row.get("Fuel type 1"), row.get("Fuel type 2")]
        yield Vehicle(row.get("Make", ""), row.get("Model", ""), url,
                      label_type="variant_as_model", model_year=year, market_type=row.get("Vehicle class", ""),
                      fuel=" / ".join(clean(v) for v in fuels if v), engine=" / ".join(v for v in attrs if v),
                      transmission=row.get("Transmission", ""), evidence_locator=f"CSV row {n}")


def epa_rows(path, url, expected_year):
    workbook = load_workbook(path, read_only=True, data_only=True)
    try:
        for sheet in workbook.worksheets:
            rows = iter(sheet.values)
            columns = {key(value): pos for pos, value in enumerate(next(rows, ())) if value}
            if not {"represented test veh make", "represented test veh model", "model year"} <= columns.keys():
                continue
            for number, values in enumerate(rows, 2):
                def field(*names):
                    for name in names:
                        idx = columns.get(key(name))
                        if idx is not None and idx < len(values) and values[idx] is not None:
                            return values[idx]
                    return ""
                actual_year = year_of(field("Model Year"))
                if actual_year != expected_year:
                    continue
                engine_code = clean(field("Engine Code"))
                engine_size = clean(field("Test Veh Displacement (L)"))
                engine = " / ".join(v for v in (f"{engine_size} L" if engine_size and engine_size != "0" else "",
                                                  engine_code if engine_code not in INVALID else "") if v)
                yield Vehicle(field("Represented Test Veh Make"), field("Represented Test Veh Model"), url,
                              label_type="variant_as_model", model_year=actual_year, engine=engine,
                              market_type=field("Vehicle Type"),
                              transmission=field("Tested Transmission Type"),
                              evidence_locator=f"{sheet.title} row {number}")
    finally:
        workbook.close()


def mlit_rows(path, url, coverage):
    workbook = load_workbook(path, read_only=True, data_only=True)
    try:
        for sheet in workbook.worksheets:
            brand = re.split(r"_", clean(sheet.title), maxsplit=1)[0].strip()
            make_local = label = variant_code = previous_engine = ""
            for number, values in enumerate(sheet.values, 1):
                if number < 9 or len(values) < 8:
                    continue
                raw_make, first, second, code, _, engine, liters, gearbox = values[:8]
                this_label = clean(first) or clean(second)
                this_code = clean(code)
                is_code = re.fullmatch(r"[A-Z0-9]{2,6}-[A-Z0-9][A-Z0-9/-]{1,26}", this_code)
                if raw_make and is_code:
                    make_local = clean(raw_make)
                if this_label and (is_code or label and this_code == ""):
                    if any(mark in this_label for mark in ("記入要領", "注）", "（注", "（※", "製造事業者", "欄には")):
                        continue
                    label = this_label
                    if not is_code:
                        variant_code = ""
                if is_code:
                    if this_code != variant_code:
                        previous_engine = ""
                    variant_code = this_code
                elif not (variant_code and not this_label and values[4] is not None and len(values) > 10 and isinstance(values[10], (int,float))):
                    continue
                if not label or not variant_code:
                    continue
                if engine is not None:
                    previous_engine = clean(engine)
                litre = f"{liters} L" if isinstance(liters, (int, float)) and 0 < liters < 15 else ""
                engine_name = " / ".join(v for v in (previous_engine, litre) if v)
                yield Vehicle(brand, label, url, label_type="catalog_model", make_local=make_local, model_local=label,
                              type_code=variant_code, engine=engine_name, transmission=clean(gearbox),
                              market_type=coverage, fuel="Diesel" if "diesel" in coverage.lower() else "",
                              evidence_locator=f"{sheet.title} row {number}",
                              observed_period="MLIT March 2026 edition")
    finally:
        workbook.close()


def loaders(source, cache, refresh=False):
    def obtain(url, filename, limit=110_000_000):
        return cached(url, cache / filename, refresh=refresh, limit=limit)
    if source == "dft":
        yield UK_FILE, uk_rows(obtain(UK_FILE, "uk.csv"), UK_FILE)
    elif source == "ademe":
        yield FR_FILE, french_rows(obtain(FR_FILE, "fr.csv"), FR_FILE)
    elif source == "nrcan":
        item = json.loads(obtain(CA_META, "canadameta.json").read_bytes())["result"]
        for res in item["resources"]:
            url = res["url"]
            name = url.rsplit("/", 1)[-1]
            if res["format"] == "CSV" and re.match(r"my\d{4}[-a-z0-9]+\.csv$", name, re.I):
                try:
                    yield url, ca_rows(obtain(url, name), url)
                except OSError as exc:
                    yield url, exc
    elif source == "epa":
        page = Selector(obtain(EPA_HOME, "epa.html").read_bytes())
        for anchor in page.css("a[href]"):
            period = re.fullmatch(r"(20\d{2}) Test Car List Data \(xlsx\)", text_from(anchor), re.I)
            if period and 2018 <= int(period[1]) <= 2027:
                url = urljoin(EPA_HOME, anchor.attrib["href"])
                try:
                    yield url, epa_rows(obtain(url, f"epa-{period[1]}.xlsx"), url, int(period[1]))
                except OSError as exc:
                    yield url, exc
    elif source == "mlit":
        for filename, (resource, description) in MLIT_FILES.items():
            url = f"https://www.mlit.go.jp/jidosha/content/{resource}.xlsx"
            try:
                yield url, mlit_rows(obtain(url, filename), url, description)
            except OSError as exc:
                yield url, exc


DATASETS = ("dft", "ademe", "nrcan", "epa", "mlit")


def run_datasets(db, cache, choices=DATASETS, refresh=False):
    for source in choices:
        market = source_meta(db, source)
        try:
            attempts = 0
            for url, records in loaders(source, cache, refresh):
                attempts += 1
                try:
                    if isinstance(records, Exception):
                        raise records
                    count = persist(db, source, market, records)
                    report(db, source, url, "ok" if count else "error", count, "" if count else "no rows matched")
                except (OSError, ValueError, KeyError) as exc:
                    report(db, source, url, "error", 0, str(exc))
            if not attempts:
                report(db, source, SOURCES[source][3], "error", 0, "no data files found")
        except (OSError, ValueError, KeyError) as exc:
            report(db, source, SOURCES[source][3], "error", 0, str(exc))


def run_fipe(db, cache, refresh=False, brand_limit=120):
    source, market = "fipe", source_meta(db, "fipe")
    try:
        url = FIPE_API + "/references"
        refs = json.loads(cached(url, cache / "fipe.json", refresh=refresh, limit=2_500_000).read_bytes())
        period = max(refs, key=lambda row: int(row["code"]))
        ref = int(period["code"])
        root_url = FIPE_API + "/cars/brands"
        query = "?" + urlencode({"reference": ref})
        brands = json.loads(cached(root_url + query, cache / f"fipe-{ref}-brands.json",
                                   refresh=refresh, limit=2_500_000).read_bytes())
    except (OSError, ValueError, KeyError) as exc:
        report(db, source, FIPE_API, "error", 0, str(exc))
        return
    for brand in brands[:brand_limit]:
        code = int(brand["code"])
        endpoint = f"{root_url}/{code}/models{query}"
        path = cache / f"fipe-{ref}-{code}.json"
        live = refresh or not path.exists()
        try:
            models = json.loads(cached(endpoint, path, refresh=refresh, limit=2_500_000).read_bytes())
            if not isinstance(models, list):
                raise ValueError("API did not return a model list")
            rows = (Vehicle(brand["name"], model["name"], endpoint, label_type="variant_as_model",
                            source_id=f'{code}:{model["code"]}', observed_period=period["month"])
                    for model in models)
            count = persist(db, source, market, rows)
            report(db, source, endpoint, "ok", count, f'{brand["name"]}, {period["month"]}')
        except (OSError, ValueError, KeyError) as exc:
            report(db, source, endpoint, "error", 0, str(exc))
            if isinstance(exc, HTTPError) and exc.code in (401, 403, 429):
                break
        if live:
            sleep(0.45)


def run_vpic(db, cache, year=2026, makes=VPIC_MAKES, refresh=False):
    source, market = "vpic", source_meta(db, "vpic")
    for make in makes:
        token = quote(make, safe="")
        endpoint = f"{VPIC_API}GetModelsForMakeYear/make/{token}/modelyear/{year}/vehicleType/car?format=json"
        path = cache / f"vpic-{year}-{token}.json"
        live = refresh or not path.exists()
        try:
            response = json.loads(cached(endpoint, path, refresh=refresh, limit=2_500_000).read_bytes())
            rows = (Vehicle(row["Make_Name"], row["Model_Name"], endpoint,
                            model_year=year, market_type="Passenger car",
                            source_id=f'{row["Make_ID"]}:{row["Model_ID"]}')
                    for row in response["Results"] if key(make_name(row["Make_Name"])) == key(make_name(make)))
            count = persist(db, source, market, rows)
            report(db, source, endpoint, "ok" if count else "empty", count, make)
        except (OSError, ValueError, KeyError) as exc:
            report(db, source, endpoint, "error", 0, str(exc))
            if isinstance(exc, HTTPError) and exc.code in (401, 403, 429):
                break
        if live:
            sleep(0.45)

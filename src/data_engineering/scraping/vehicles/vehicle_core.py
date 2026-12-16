from __future__ import annotations

import csv
from dataclasses import dataclass
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import sqlite3
import ssl
from tempfile import NamedTemporaryFile
from time import monotonic, sleep
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

import certifi
from protego import Protego
from scrapling.fetchers import Fetcher

HOME = Path(__file__).resolve().parent
USER_AGENT = "VehicleCatalogResearch/1.0"
TLS = ssl.create_default_context(cafile=certifi.where())

REGIONS = {
    "GB": "Europe", "FR": "Europe", "CA": "Americas", "US": "Americas",
    "BR": "Americas", "JP": "Asia", "IN": "Asia", "CN": "Asia",
    "MA": "Africa", "ZA": "Africa", "KE": "Africa",
}
ALIASES = {
    "b.m.w.": "BMW", "vw": "Volkswagen", "vw - volkswagen": "Volkswagen",
    "mercedes benz": "Mercedes-Benz", "mercedes-benz": "Mercedes-Benz",
    "mercedes-benz/m.benz": "Mercedes-Benz", "gm - chevrolet": "Chevrolet",
    "chevrolet/gm": "Chevrolet", "citröen": "Citroën", "citroen": "Citroën",
    "skoda": "Škoda", "alfa-romeo": "Alfa Romeo", "landrover": "Land Rover",
    "land rover": "Land Rover", "aston martin": "Aston Martin",
    "bmw": "BMW", "byd": "BYD", "ds": "DS", "mg": "MG", "gmc": "GMC",
    "ram": "Ram", "chery": "Chery", "maruti suzuki": "Maruti Suzuki",
    "vw volkswagen": "Volkswagen", "general motors": "General Motors",
}
INVALID = {"", "-", "—", "?", "unknown", "other", "not stated", "not known", "missing",
           "unavailable", "unspecified", "undefined", "unk", "model missing", "make missing",
           "other model", "other models", "(blank)", "n/a", "na", "not recorded", "no model",
           "not available", "autres", "inconnu", "non renseigné", "0"}


def clean(value):
    if value is None:
        return ""
    return " ".join(str(value).replace("\u00ad", "").split())


def key(value):
    return unicodedata.normalize("NFKC", clean(value)).casefold()


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def year_of(value):
    value = clean(value)
    return int(value) if re.fullmatch(r"(?:19|20)\d{2}", value) else None


def make_name(name):
    name = unicodedata.normalize("NFKC", clean(name))
    return ALIASES.get(key(name), name.title() if name.isupper() else name)


def without_make(label, brand):
    label, brand = clean(label), clean(brand)
    match = re.match(re.escape(brand) + r"\s+", label, flags=re.IGNORECASE)
    return label[match.end():] if match else label


@dataclass
class Vehicle:
    make: str
    model: str
    evidence_url: str
    label_type: str = "catalog_model"
    variant: str = ""
    model_year: int | None = None
    make_local: str = ""
    model_local: str = ""
    market_type: str = ""
    fuel: str = ""
    engine: str = ""
    transmission: str = ""
    type_code: str = ""
    source_id: str = ""
    evidence_locator: str = ""
    observed_period: str = ""


def request(url, *, limit=110_000_000, timeout=35):
    req = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(req, timeout=timeout, context=TLS) as response:
        content = response.read(limit + 1)
    if len(content) > limit:
        raise ValueError(f"response exceeded {limit} bytes")
    return content


def cached(url, path, *, refresh=False, limit=110_000_000):
    if path.exists() and not refresh:
        return path
    content = request(url, limit=limit)
    path.parent.mkdir(exist_ok=True, parents=True)
    with NamedTemporaryFile(dir=path.parent, suffix=".part", delete=False) as f:
        name = Path(f.name)
        f.write(content)
    try:
        name.replace(path)
    finally:
        name.unlink(missing_ok=True)
    return path


def csv_rows(path, *, delimiter=",", encoding="utf-8-sig"):
    try:
        with path.open(encoding=encoding, newline="") as file:
            yield from csv.DictReader(file, delimiter=delimiter)
    except UnicodeDecodeError as exc:
        raise ValueError(f"{encoding} decode failed for {path.name}") from exc


class PublicPages:
    def __init__(self):
        self.policies = {}
        self.last = {}
        self.paused = set()

    def get(self, url):
        original = urlsplit(url).hostname
        for _ in range(4):
            current = urlsplit(url)
            host = current.hostname
            if current.scheme != "https" or host != original or current.username:
                raise ValueError("redirect outside the original HTTPS host")
            if host in self.paused:
                raise ValueError("source paused after an access restriction")
            if host not in self.policies:
                try:
                    body = request(f"https://{host}/robots.txt", limit=500_000).decode("utf-8", "replace")
                except HTTPError as exc:
                    if exc.code not in (404, 410):
                        self.paused.add(host)
                        raise
                    body = ""
                self.policies[host] = Protego.parse(body)
            policy = self.policies[host]
            if not policy.can_fetch(url, USER_AGENT):
                raise ValueError("path excluded by robots.txt")
            delay = max(1.2, policy.crawl_delay(USER_AGENT) or 0)
            sleep(max(0., self.last.get(host, 0.) + delay - monotonic()))
            page = Fetcher.get(url, headers={"User-Agent": USER_AGENT}, impersonate=None,
                               stealthy_headers=False, timeout=22, retries=1, follow_redirects=False)
            self.last[host] = monotonic()
            if page.status in (301, 302, 303, 307, 308):
                target = urljoin(url, page.headers.get("location", ""))
                if any(word in urlsplit(target).path.lower() for word in ("captcha", "/login", "challenge")):
                    self.paused.add(host)
                    raise ValueError("access challenge or login")
                url = target
                continue
            if page.status in (401, 403, 429, 503) or any(
                marker in page.body[:16000].lower()
                for marker in (b"cf-chl-", b"<title>just a moment", b"<title>access denied")
            ):
                self.paused.add(host)
                raise ValueError(f"HTTP {page.status} or access challenge")
            if page.status != 200:
                raise ValueError(f"HTTP {page.status}")
            return page
        raise ValueError("redirect limit reached")


def text_from(node):
    return clean(node.get_all_text(separator=" "))


def first_text(node, selector):
    return next((text_from(child) for child in node.css(selector) if text_from(child)), "")


def connect(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=60)
    db.executescript((HOME / "schema.sql").read_text(encoding="utf-8"))
    return db


def register(db, source, market, display_name, mode, url, rights, coverage):
    with db:
        db.execute("INSERT INTO sources VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET "
                   "coverage=excluded.coverage, license_or_access=excluded.license_or_access, homepage=excluded.homepage",
                   (source, market, REGIONS[market], display_name, mode, url, rights, coverage))


def report(db, source, url, status, count, message=""):
    with db:
        db.execute("INSERT INTO runs(source,url,outcome,rows_found,message,observed_at) VALUES(?,?,?,?,?,?)",
                   (source, url, status, count, message, now()))
    print(f"{source}: {status} ({count}) {message}", flush=True)


def persist(db, source, market, records):
    observed_at = now()
    rows = []
    for item in records:
        make = clean(item.make)
        model = clean(item.model)
        mk = make_name(make)
        if key(make) in INVALID or key(model) in INVALID or not model or len(model) > 180:
            continue
        features = (
            source, market, REGIONS[market], key(mk), key(model), mk,
            make, model, item.label_type, clean(item.variant), item.model_year,
            clean(item.make_local), clean(item.model_local), clean(item.market_type),
            clean(item.fuel), clean(item.engine), clean(item.transmission), clean(item.type_code),
            clean(item.source_id), clean(item.evidence_locator), clean(item.observed_period), item.evidence_url,
        )
        # Keep measurements that disagree and merge identical observations from
        # one source. For published records the row locator is audit metadata.
        identity = features[:19] + features[20:]
        row_id = sha256(json.dumps(identity, ensure_ascii=False).encode()).hexdigest()[:32]
        rows.append((row_id, *features, observed_at))
    with db:
        db.executemany(
            "INSERT INTO observations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) "
            "ON CONFLICT(observation_id) DO UPDATE SET observed_at=excluded.observed_at",
            rows,
        )
    return len({row[0] for row in rows})

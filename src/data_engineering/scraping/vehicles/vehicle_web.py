from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import json
import re
from urllib.parse import urljoin, urlsplit

from vehicle_core import PublicPages, Vehicle, clean, first_text, persist, register, report, text_from, without_make

WANDALOO = "https://www.wandaloo.com/neuf/"
SITES = {
    "wandaloo": ("MA", "Wandaloo Maroc", WANDALOO,
                                   "Passenger vehicles in the public new-car catalog by brand."),
    "moteur_ma": ("MA", "Moteur.ma Porsche", "https://www.moteur.ma/fr/neuf/voiture/porsche/",
                  "Porsche model index filling the missing new-car entries in Wandaloo. Current availability varies."),
    "toyota_za": ("ZA", "Toyota South Africa", "https://www.toyota.co.za/vehicles",
                  "Public country product line. Model families and published body classifications."),
    "suzuki_za": ("ZA", "Suzuki Auto South Africa", "https://www.suzukiauto.co.za/cars",
                  "Passenger cars from public model cards. Display labels are resolved from product slugs."),
    "cfao_ke": ("KE", "CFAO Mobility Kenya", "https://cfaomobility.co.ke/cfao-mobility-brands/toyota/",
                "Public Toyota dealer range. Published model names can include a trim."),
    "mahindra_in": ("IN", "Mahindra Auto India", "https://auto.mahindra.com/suv",
                   "SUV models from the official product range."),
    "hyundai_in": ("IN", "Hyundai Motor India", "https://www.hyundai.com/in/en/find-a-car",
                    "Published passenger model links in the vehicle finder."),
    "kia_in": ("IN", "Kia India", "https://www.kia.com/in/our-vehicles.html",
                "Published passenger model links in Kia India's vehicle navigation."),
    "byd_cn": ("CN", "BYD China", "https://www.byd.com/cn",
               "Promoted models with published Chinese model labels in the homepage carousel."),
    "byd_br": ("BR", "BYD Brasil", "https://www.byd.com/br/carros-eletricos-byd",
               "Public Brazilian product links with local names."),
}


def wandaloo_pages(client, seed, brand_limit):
    page = client.get(seed)
    brands = {}
    for anchor in page.css("#neuf-marque a[href]"):
        href = urljoin(seed, anchor.attrib["href"])
        label = re.fullmatch(r"Gamme et tarifs de (.+) neuve au Maroc", anchor.attrib.get("title", ""))
        path = urlsplit(href).path
        if label and re.fullmatch(r"/neuf/[a-z0-9-]+/", path) and urlsplit(href).hostname == "www.wandaloo.com":
            brands[href] = label[1]
    if not brands:
        raise ValueError("no links matched the new-car brands section")
    for url, brand in list(brands.items())[:brand_limit]:
        try:
            page = client.get(url)
            rows = {}
            for anchor in page.css("h3 a[href]"):
                ref = urljoin(url, anchor.attrib["href"])
                path = urlsplit(ref).path
                if urlsplit(ref).hostname != "www.wandaloo.com" or not path.startswith(urlsplit(url).path):
                    continue
                if not re.fullmatch(r"/neuf/[a-z0-9-]+/[a-z0-9-]+/", path):
                    continue
                label = text_from(anchor)
                model = without_make(label, brand)
                if label and model != label:
                    rows[ref] = Vehicle(brand, model, ref, source_id=path, observed_period="New-car catalog",
                                        evidence_locator=url)
            yield url, list(rows.values()), ""
        except (OSError, ValueError, RuntimeError) as exc:
            yield url, [], str(exc)
            if "paused" in str(exc) or "HTTP 403" in str(exc) or "HTTP 429" in str(exc):
                return


def toyota_za(page, url):
    payload = page.css("script#__NEXT_DATA__::text").get()
    if not payload:
        raise ValueError("official vehicle range missing from the HTML")
    root = json.loads(str(payload))
    entries = root.get("props", {}).get("pageProps", {}).get("vehicleListByCategory", {}).get("All")
    if not entries:
        # The public page can nest the vehicle category map inside its page properties.
        def find_all(obj):
            if isinstance(obj, dict):
                group = next((v.get("All") for k,v in obj.items()
                              if k.lower().endswith("bycategory") and isinstance(v, dict) and v.get("All")), None)
                if group:
                    return group
                for value in obj.values():
                    result = find_all(value)
                    if result:
                        return result
            return None
        entries = find_all(root)
    for row in entries or []:
        if not row.get("rangeCode") or not row.get("name"):
            continue
        yield Vehicle("Toyota", without_make(row["name"], "Toyota"), url,
                      market_type=clean(row.get("vehicleType") or row.get("category")),
                      source_id=str(row["rangeCode"]), observed_period="Published lineup")


def moteur_ma(page, url):
    for title in page.css("h4"):
        wording = text_from(title)
        links = title.xpath("./ancestor::a[1]/@href").getall()
        if not links or not wording.upper().startswith("PORSCHE "):
            continue
        evidence = urljoin(url, str(links[0]))
        path = urlsplit(evidence).path
        if urlsplit(evidence).hostname == "www.moteur.ma" and re.fullmatch(r"/fr/neuf/voiture/porsche/[a-z0-9-]+/", path):
            yield Vehicle("Porsche", without_make(wording, "Porsche"), evidence,
                          source_id=path, observed_period="Published model index")


def cfao_ke(page, url):
    for card in page.css("section.motiz"):
        heading = first_text(card, "h3")
        if heading:
            product_urls = card.css("a[href]::attr(href)").getall()
            evidence = urljoin(url, str(product_urls[0])) if product_urls else url
            if not evidence.startswith("https://"):
                evidence = url
            yield Vehicle("Toyota", without_make(heading, "Toyota"), evidence,
                          label_type="variant_as_model", observed_period="Published lineup")


def mahindra_in(page, url):
    for anchor in page.css("a.link.explore-button[title][href]"):
        title = clean(anchor.attrib["title"])
        href = anchor.attrib["href"]
        if title.startswith("Explore ") and href.startswith("/suv/"):
            yield Vehicle("Mahindra", title.removeprefix("Explore "), urljoin(url, href),
                          market_type="SUV", observed_period="Published lineup")


def suzuki_za(page, url):
    names = {"s-presso": "S-Presso", "xl6": "XL6", "jimny-5-door": "Jimny 5-Door"}
    for anchor in page.css("a[href^='/cars/']"):
        path = urlsplit(anchor.attrib["href"]).path
        slug = path.strip("/").split("/")[-1]
        if not re.fullmatch(r"[a-z0-9-]+", slug) or "Commercial" in text_from(anchor):
            continue
        name = names.get(slug, slug.replace("-", " ").title())
        yield Vehicle("Suzuki", name, urljoin(url, path), source_id=slug,
                      observed_period="Published lineup")


def hyundai_in(page, url):
    for anchor in page.css("a[href^='/in/en/find-a-car/']"):
        path = urlsplit(anchor.attrib["href"]).path
        match = re.fullmatch(r"/in/en/find-a-car/([a-z0-9-]+)/highlights(?:\.html)?", path)
        label = text_from(anchor)
        if match and 2 <= len(label) <= 28 and not label.lower().startswith(("view ", "explore", "know more")):
            yield Vehicle("Hyundai", label, urljoin(url, path), source_id=match[1],
                          observed_period="Published lineup")


def kia_in(page, url):
    for anchor in page.css("a[href^='/in/our-vehicles/']"):
        path = urlsplit(anchor.attrib["href"]).path
        match = re.fullmatch(r"/in/our-vehicles/([a-z0-9-]+)\.html", path)
        title = text_from(anchor)
        if match and 2 <= len(title) <= 26:
            label = re.sub(r"^ALL NEW\s+", "", title, flags=re.I)
            yield Vehicle("Kia", label, urljoin(url, path), source_id=match[1],
                          observed_period="Published lineup")


def byd_cn(page, url):
    for banner in page.css(".banner-content"):
        title = first_text(banner, ".banner-title")
        anchors = banner.css("a[href*='/models/']::attr(href)").getall()
        if title and anchors:
            href = str(anchors[0])
            yield Vehicle("BYD", title, urljoin(url, href), make_local="比亚迪", model_local=title,
                          label_type="variant_as_model", observed_period="Published promotion")


def byd_br(page, url):
    for anchor in page.css("a[href^='/br/car/']"):
        label = text_from(anchor)
        if label.startswith("BYD "):
            yield Vehicle("BYD", without_make(label, "BYD"), urljoin(url, anchor.attrib["href"]),
                          label_type="variant_as_model", observed_period="Published lineup")


PARSERS = {func.__name__: func for func in
           (moteur_ma, toyota_za, suzuki_za, cfao_ke, mahindra_in, hyundai_in, kia_in, byd_cn, byd_br)}


def collect(client, source, seed, brand_limit):
    try:
        if source == "wandaloo":
            yield from wandaloo_pages(client, seed, brand_limit)
        else:
            page = client.get(seed)
            yield str(page.url), list(PARSERS[source](page, str(page.url))), ""
    except (OSError, RuntimeError, ValueError) as exc:
        yield seed, [], str(exc)


def run_sites(db, chosen, brand_limit):
    for source in chosen:
        market, name, seed, coverage = SITES[source]
        register(db, source, market, name, "Scrapling HTTP", seed, "Public catalog. Publisher terms apply.", coverage)
    # One worker per website and sequential requests within each host/scope.
    # The two BYD URLs share a host and run together in one worker.
    grouped = {}
    for source in chosen:
        host = urlsplit(SITES[source][2]).hostname
        grouped.setdefault(host, []).append(source)
    def gather(group):
        client = PublicPages()
        for source in group:
            for url, rows, message in collect(client, source, SITES[source][2], brand_limit):
                yield source, url, rows, message
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = [pool.submit(list, gather(group)) for group in grouped.values()]
        from concurrent.futures import as_completed
        for task in as_completed(futures):
            for source, url, rows, error in task.result():
                count = persist(db, source, SITES[source][0], rows)
                report(db, source, url, "ok" if count else "skipped", count, error or ("" if count else "no rows matched"))

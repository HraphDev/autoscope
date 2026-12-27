// Logos automobiles PNG transparents via parkr-app/car-logos (GitHub Pages)
// + fallback filippofilip95/car-logos-dataset (jsDelivr) + fallback initiales.
const BRANDS_JSON = "https://parkr-app.github.io/car-logos/brands.json";
const PNG_BASE = "https://parkr-app.github.io/car-logos/png/m/";
const FALLBACK_JSON =
  "https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@v2.8.0/logos/data.json";

let cache = null;
let loading = null;

export function slugifyMake(make) {
  if (!make) return "";
  return String(make)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function loadLogos() {
  if (cache) return Promise.resolve(cache);
  if (loading) return loading;

  loading = fetch(BRANDS_JSON)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((brands) => {
      const map = new Map();
      for (const b of brands) {
        const s = slugifyMake(b.name || b.slug || "");
        if (s) map.set(s, "parkr");
      }
      cache = map;
      return map;
    })
    .catch(() =>
      fetch(FALLBACK_JSON)
        .then((r) => r.json())
        .then((items) => {
          const map = new Map();
          for (const it of items) {
            const url = it?.image?.optimized || it?.image?.thumb || it?.image?.original;
            if (it?.slug && url) map.set(it.slug, url);
          }
          cache = map;
          return map;
        })
        .catch(() => {
          cache = new Map();
          return cache;
        })
    );

  return loading;
}

export async function getLogoUrl(make) {
  const map = await loadLogos();
  const slug = slugifyMake(make);
  if (!slug) return null;
  const hit = map.get(slug);
  if (!hit) return null;
  if (hit === "parkr") return `${PNG_BASE}${slug}.png`;
  return hit;
}

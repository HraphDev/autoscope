const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const int = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

// Renvoient « — » si la valeur est absente, au lieu d'afficher un faux 0.
export const fmtUsd = (v) => (isNum(v) ? usd.format(v) : "—");
export const fmtInt = (v) => (isNum(v) ? int.format(v) : "—");
export const fmtMiles = (v) => (isNum(v) ? `${int.format(v)} mi` : "—");

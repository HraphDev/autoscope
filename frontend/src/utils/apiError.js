import api from "../api/client";

/**
 * Transforme n'importe quelle erreur Axios/FastAPI en texte lisible.
 * FastAPI renvoie `detail` sous forme de TEXTE (HTTPException) ou de
 * TABLEAU d'objets {loc, msg, type} (erreur de validation 422) : passer ce
 * tableau directement à React ferait planter la page.
 */
export function formatApiError(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc.filter((p) => p !== "body" && p !== "query").join(".") : "";
        return field ? `${field} : ${d.msg}` : d.msg;
      })
      .join(" ; ");
  }
  if (error?.response) return `Erreur ${error.response.status} renvoyée par l'API.`;
  if (error?.request) {
    return `Impossible de joindre l'API (${api.defaults.baseURL}). Le backend est-il démarré ?`;
  }
  return error?.message || "Erreur inconnue.";
}

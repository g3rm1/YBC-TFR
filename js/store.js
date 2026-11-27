/* Stockage des rendez-vous.
   - Mode "remote" : API_URL renseignée dans config.js, les rendez-vous sont lus et écrits
     via la fonction Scaleway (scaleway/handler.py), partagés par toute l'équipe.
   - Mode "local"  : API_URL vide, les rendez-vous restent dans le navigateur (mode test). */
import { API_URL } from "../config.js?v=20261128b";

export const mode = API_URL ? "remote" : "local";
const base = API_URL.replace(/\/+$/, "");
const LOCAL_KEY = "tfr-local-rdv";

async function api(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* réponse vide */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || "HTTP " + res.status);
    err.status = res.status;
    throw err;
  }
  return data;
}

function localLoad() {
  try { const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); return Array.isArray(v) ? v : []; }
  catch (e) { return []; }
}
function localSave(list) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Tous les rendez-vous, sous forme d'objets { id, client, ams, ... }. */
export async function list() {
  if (mode === "remote") return (await api("GET", "/rdv")).items || [];
  return localLoad();
}

export async function create(rdv) {
  if (mode === "remote") return api("POST", "/rdv", rdv);
  const item = { ...rdv, id: newId() };
  localSave([...localLoad(), item]);
  return item;
}

export async function update(id, rdv) {
  if (mode === "remote") return api("PUT", "/rdv/" + encodeURIComponent(id), rdv);
  localSave(localLoad().map(x => (x.id === id ? { ...x, ...rdv, id } : x)));
}

export async function remove(id) {
  if (mode === "remote") return api("DELETE", "/rdv/" + encodeURIComponent(id));
  localSave(localLoad().filter(x => x.id !== id));
}

/** Import en masse (fichier rdv-initial.json). Renvoie le nombre de rendez-vous importés. */
export async function importMany(items) {
  if (mode === "remote") return (await api("POST", "/import", { items })).count;
  const byId = new Map(localLoad().map(x => [x.id, x]));
  let n = 0;
  for (const it of items) {
    if (!it || typeof it !== "object") continue;
    const id = typeof it.id === "string" && it.id ? it.id : newId();
    byId.set(id, { ...it, id });
    n++;
  }
  localSave([...byId.values()]);
  return n;
}

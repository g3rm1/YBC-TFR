/* Agenda des AM, Tech for Retail 2026.
   - Écran d'accueil : chacun choisit son prénom (pas de connexion).
   - Un AM voit sa propre page ; JC voit la vue d'ensemble (par jour ou par AM).
   - Les rendez-vous passent par js/store.js (fonction Scaleway, ou appareil en mode test). */
import { AMS, COMPETITORS, PARTNERS, CONFS, BRANDS, DAYS, STATUS, PRES } from "./data.js";
import * as store from "./store.js";

/* ---------- Utilitaires ---------- */
const $ = id => document.getElementById(id);
const amById = Object.fromEntries(AMS.map(a => [a.id, a]));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fmt = t => (t ? t.replace(":", "h").replace(/h00$/, "h") : "");
const VIEWS = ["tous", ...AMS.map(a => a.id)];
const PROFILE_KEY = "tfr-profile";
const REFRESH_MS = 20000;

/* ---------- État ---------- */
let meetings = [];          // rendez-vous normalisés
let syncState = "loading";  // loading | ready | error
let profile = null;         // id de l'AM choisi sur l'accueil
let view = "tous";          // "tous" ou un id d'AM
let groupMode = "jour";     // vue d'ensemble : "jour" ou "am"
let editingId = null;

try { const p = localStorage.getItem(PROFILE_KEY); if (amById[p]) profile = p; } catch (e) {}
const teamView = () => !profile || profile === "jc";
const who = () => (profile ? amById[profile].name : "Équipe");

/* ---------- Normalisation (les données viennent du réseau : on ne fait confiance à rien) ---------- */
function sortKey(start, w) {
  if (start) return start;
  const m = /(\d{1,2})\s*h\s*(\d{2})?/i.exec(w || "");
  if (m) return m[1].padStart(2, "0") + ":" + (m[2] || "00");
  if (/matin/i.test(w || "")) return "11:30";
  if (/apr[eè]s/i.test(w || "")) return "14:00";
  return "23:59";
}
function normalize(d) {
  if (!d || typeof d !== "object" || typeof d.id !== "string") return null;
  const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const time = v => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : "");
  const start = time(d.start), end = time(d.end), w = str(d.window, 60);
  const ams = Array.isArray(d.ams) ? d.ams.filter(a => amById[a]) : [];
  const contacts = Array.isArray(d.contacts)
    ? d.contacts.slice(0, 12).map(c => ({ n: str(c && c.n, 120), r: str(c && c.r, 120), phone: str(c && c.phone, 40), nophone: !!(c && c.nophone) })).filter(c => c.n)
    : [];
  return {
    id: d.id, seed: !!d.seed, alert: !!d.alert,
    day: d.day === "lun" || d.day === "mar" ? d.day : null,
    start, end: start && end ? end : "", window: w, sort: sortKey(start, w),
    client: str(d.client, 120) || "Sans nom",
    ams: ams.length ? ams : ["jc"],
    status: STATUS[d.status] ? d.status : "ok",
    contacts, note: str(d.note, 300),
  };
}

/* ---------- Synchronisation ---------- */
async function refresh() {
  try {
    meetings = (await store.list()).map(normalize).filter(Boolean);
    syncState = "ready";
  } catch (e) {
    syncState = "error";
  }
  render();
}
setInterval(() => { if (store.mode === "remote" && !document.hidden) refresh(); }, REFRESH_MS);
document.addEventListener("visibilitychange", () => { if (!document.hidden && store.mode === "remote") refresh(); });

/* ---------- Calculs ---------- */
function computeConflicts() {
  meetings.forEach(m => (m.conflicts = []));
  for (let i = 0; i < meetings.length; i++) for (let j = i + 1; j < meetings.length; j++) {
    const a = meetings[i], b = meetings[j];
    if (!a.day || a.day !== b.day || !a.start || !b.start || !a.end || !b.end) continue;
    const shared = a.ams.filter(x => b.ams.includes(x));
    if (!shared.length) continue;
    if (toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)) {
      const names = shared.map(x => amById[x].name).join(", ");
      a.conflicts.push(`${names} : chevauche ${b.client}`);
      b.conflicts.push(`${names} : chevauche ${a.client}`);
    }
  }
}
const visible = () => (view === "tous" ? meetings : meetings.filter(m => m.ams.includes(view)));

/* ---------- Rendu ---------- */
function renderFilters() {
  $("filters-nav").hidden = !teamView();
  $("filters").innerHTML = VIEWS.map(v => {
    const a = amById[v];
    const n = v === "tous" ? meetings.length : meetings.filter(m => m.ams.includes(v)).length;
    const label = a ? `<span class="dot" style="--c:var(--am-${v})"></span>${esc(a.name)}` : "Vue d'ensemble";
    return `<button class="chip-btn" data-v="${v}" aria-pressed="${v === view}">${label}<span class="n">${n}</span></button>`;
  }).join("");
}

function renderKpis() {
  const list = visible();
  const people = list.flatMap(m => m.contacts.filter(c => !c.nophone));
  const missing = people.filter(c => !c.phone).length;
  const tbc = list.filter(m => m.status !== "ok").length;
  $("kpis").innerHTML =
    `<div class="kpi"><b>${list.length}</b><span>rendez-vous</span></div>` +
    `<div class="kpi${tbc ? " alert" : ""}"><b>${tbc}</b><span>à confirmer</span></div>` +
    `<div class="kpi${missing ? " alert" : ""}"><b>${missing}/${people.length}</b><span>numéros manquants</span></div>`;
}

function renderBanner() {
  const a = amById[view];
  let html = a
    ? `<h2><span class="dot" style="--c:var(--am-${a.id})"></span>${esc(a.name)}</h2><p>${esc(a.presence)}</p>`
    : `<h2>Vue d'ensemble</h2><p>Tous les rendez-vous de l'équipe.</p>
       <div class="seg" role="group" aria-label="Regrouper">
         <button class="seg-btn" data-group="jour" aria-pressed="${groupMode === "jour"}">Par jour</button>
         <button class="seg-btn" data-group="am" aria-pressed="${groupMode === "am"}">Par AM</button>
       </div>`;
  html += `<div class="actions"><button class="btn primary" id="add-open">+ Nouveau rendez-vous</button>
           <button class="btn" id="ask">Copier la demande de numéros pour JC</button></div>`;
  const msg = store.mode === "local"
    ? "Mode test : les rendez-vous sont enregistrés seulement sur cet appareil."
    : syncState === "error" ? "Impossible de joindre le serveur. Les rendez-vous affichés ne sont peut-être pas à jour." : "";
  if (msg) html += `<p class="sync">${esc(msg)}</p>`;
  $("banner").innerHTML = html;
}

function card(m, showDay) {
  const [cls, label] = STATUS[m.status];
  const dayLbl = showDay ? `<div class="dlabel">${m.day === "lun" ? "Lun. 30" : m.day === "mar" ? "Mar. 1er" : "Jour ?"}</div>` : "";
  const time = dayLbl + (m.start
    ? `<div class="s">${fmt(m.start)}</div>${m.end ? `<div class="e">${fmt(m.end)}</div>` : ""}`
    : `<div class="fuzzy">À caler</div><div class="e">${esc(m.window || "Heure à définir")}</div>`);
  const ams = m.ams.map(x => `<span class="am-tag" style="--c:var(--am-${x})"><span class="dot"></span>${esc(amById[x].name)}</span>`).join("");
  const contacts = m.contacts.map(c => {
    const phone = c.nophone ? ""
      : c.phone ? `<span class="c-phone"><span class="num">${esc(c.phone)}</span><button class="copy" data-copy="${esc(c.phone)}">Copier</button></span>`
      : `<span class="c-phone"><span class="missing">N° à récupérer</span></span>`;
    return `<li><span class="c-name">${esc(c.n)}</span>${c.r ? `<span class="c-role">${esc(c.r)}</span>` : ""}${phone}</li>`;
  }).join("");
  const notes = m.conflicts.map(t => `<div class="note bad">Conflit · ${esc(t)}</div>`).join("") +
    (m.note ? `<div class="note${m.alert ? " bad" : ""}">${esc(m.note)}</div>` : "");
  return `<article class="mtg${m.conflicts.length || m.alert ? " conflict" : ""}">
    <div class="time">${time}</div>
    <div class="body">
      <div class="row1"><h3>${esc(m.client)}</h3>${m.seed ? "" : `<span class="pill new">Ajouté</span>`}<span class="pill ${cls}">${label}</span></div>
      <div class="ams">${ams}</div>
      <ul class="contacts">${contacts}</ul>${notes}
      <div class="card-actions"><button class="edit" data-edit="${esc(m.id)}">Modifier</button><button class="del" data-del="${esc(m.id)}">Supprimer</button></div>
    </div></article>`;
}

function emptyText() {
  if (syncState === "loading") return "Chargement des rendez-vous…";
  if (view === "thibault") return "En attente des rendez-vous de Thibault F.";
  return "Aucun rendez-vous ce jour.";
}

function renderByDay() {
  const list = visible();
  return DAYS.map(d => {
    const ms = list.filter(m => m.day === d.id);
    if (d.id === null && !ms.length) return "";
    const fixed = ms.filter(m => m.start).sort((a, b) => toMin(a.start) - toMin(b.start));
    const flex = ms.filter(m => !m.start).sort((a, b) => toMin(a.sort) - toMin(b.sort));
    let body = ms.length ? "" : `<div class="empty">${emptyText()}</div>`;
    if (fixed.length) body += `<div class="group-label">Heure fixée</div>` + fixed.map(m => card(m)).join("");
    if (flex.length) body += `<div class="group-label">Créneau à caler</div>` + flex.map(m => card(m)).join("");
    return `<section class="day"><div class="day-head"><h2>${d.label}</h2><span>${ms.length} rdv</span></div>${body}</section>`;
  }).join("");
}

function renderByAm() {
  const dayIdx = d => (d === "lun" ? 0 : d === "mar" ? 1 : 2);
  return AMS.map(a => {
    const ms = meetings.filter(m => m.ams.includes(a.id))
      .sort((x, y) => dayIdx(x.day) - dayIdx(y.day) || toMin(x.sort) - toMin(y.sort));
    const body = ms.length ? ms.map(m => card(m, true)).join("") : `<div class="empty">Aucun rendez-vous.</div>`;
    return `<section class="day"><div class="day-head"><h2><span class="dot" style="--c:var(--am-${a.id})"></span> ${esc(a.name)}</h2><span>${ms.length} rdv</span></div>${body}</section>`;
  }).join("");
}

function renderImport() {
  $("import-box").hidden = !(syncState === "ready" && meetings.length === 0);
}

function render() {
  computeConflicts();
  renderFilters();
  renderKpis();
  renderBanner();
  $("days").innerHTML = view === "tous" && groupMode === "am" ? renderByAm() : renderByDay();
  renderImport();
}

function renderStatic() {
  const rows = list => `<tr><th>Société</th><th>Présence</th><th>Stand</th></tr>` + list.map(x => {
    const [cls, label] = PRES[x.presence];
    return `<tr><td>${esc(x.n)}${x.info ? `<small>${esc(x.info)}</small>` : ""}</td><td><span class="pill ${cls}">${label}</span></td><td class="stand">${esc(x.stand || "–")}</td></tr>`;
  }).join("");
  $("t-comp").innerHTML = rows(COMPETITORS);
  $("t-part").innerHTML = rows(PARTNERS);

  $("confs").innerHTML = DAYS.filter(d => d.id).map(d => {
    const cs = CONFS.filter(c => c.day === d.id);
    return `<section class="day"><div class="day-head"><h2>${d.label}</h2><span>${cs.length} talks</span></div><div>` +
      cs.map(c => `<div class="conf"><span class="h">${fmt(c.h)}</span><span class="t">${esc(c.t)}</span><span class="who">${esc(c.w)}</span></div>`).join("") +
      `</div></section>`;
  }).join("");

  const sectors = [...new Set(BRANDS.map(b => b.s))];
  $("brands").innerHTML = sectors.map(s =>
    `<div class="tbl-wrap"><h3>${esc(s)}</h3><table><tr><th>Enseigne</th><th>Intervenants</th><th>Créneau</th></tr>` +
    BRANDS.filter(b => b.s === s).map(b => `<tr><td><strong>${esc(b.e)}</strong>${b.rdv ? `<span class="pill ok">RDV prévu</span>` : ""}</td><td>${esc(b.w)}</td><td class="stand">${esc(b.c || "–")}</td></tr>`).join("") +
    `</table></div>`).join("");

  $("profiles").innerHTML = AMS.map(a =>
    `<button class="profile-btn" type="button" data-profile="${a.id}" style="--c:var(--am-${a.id})"><span class="dot"></span><span>${esc(a.name)}<small>${esc(a.presence)}</small></span></button>`).join("");
}

/* ---------- Petits outils ---------- */
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}
function copy(text, anchor) {
  const fallback = () => {
    let ta = anchor.parentElement.querySelector("textarea.fallback");
    if (!ta) { ta = document.createElement("textarea"); ta.className = "fallback"; ta.readOnly = true; anchor.parentElement.appendChild(ta); }
    ta.value = text; ta.focus(); ta.select();
    toast("Texte sélectionné : copiez-le avec Ctrl/Cmd + C");
  };
  try { navigator.clipboard.writeText(text).then(() => toast("Copié"), fallback); } catch (e) { fallback(); }
}
function askText() {
  const byClient = {};
  meetings.forEach(m => m.contacts.forEach(c => {
    if (!c.nophone && !c.phone) (byClient[m.client] = byClient[m.client] || new Set()).add(c.n);
  }));
  return "Salut JC, peux-tu me retrouver dans Salesforce les numéros de ces contacts pour Tech for Retail ?\n\n" +
    Object.entries(byClient).map(([cl, s]) => `• ${cl} : ${[...s].join(", ")}`).join("\n");
}

/* ---------- Formulaire ---------- */
function contactRow(c = {}) {
  const row = document.createElement("div");
  row.className = "crow";
  row.innerHTML = `<input class="cname" aria-label="Nom de l'interlocuteur" placeholder="Nom" autocomplete="off">
    <input class="crole" aria-label="Fonction" placeholder="Fonction" autocomplete="off">
    <input class="cphone" aria-label="Téléphone" placeholder="Téléphone" inputmode="tel" autocomplete="off">
    <button type="button" class="x" aria-label="Retirer cet interlocuteur">×</button>`;
  row.querySelector(".cname").value = c.n || "";
  row.querySelector(".crole").value = c.r || "";
  row.querySelector(".cphone").value = c.phone || "";
  if (c.nophone) row.dataset.nophone = "1";
  $("f-contacts").appendChild(row);
}

function openForm(m) {
  editingId = m ? m.id : null;
  $("add-form").reset();
  $("f-title").textContent = m ? `Modifier : ${m.client}` : "Nouveau rendez-vous";
  $("f-submit").textContent = m ? "Enregistrer les modifications" : "Enregistrer le rendez-vous";
  const selected = m ? m.ams : [view === "tous" ? profile : view].filter(Boolean);
  $("f-ams").innerHTML = AMS.map(a =>
    `<label><input type="checkbox" value="${a.id}" ${selected.includes(a.id) ? "checked" : ""}><span class="dot" style="--c:var(--am-${a.id})"></span>${esc(a.name)}</label>`).join("");
  $("f-contacts").innerHTML = "";
  (m && m.contacts.length ? m.contacts : [{}]).forEach(c => contactRow(c));
  if (m) {
    $("f-client").value = m.client; $("f-day").value = m.day || "";
    $("f-start").value = m.start; $("f-end").value = m.end;
    $("f-status").value = m.status; $("f-window").value = m.window; $("f-note").value = m.note;
  }
  $("f-error").hidden = true;
  $("add-panel").hidden = false;
  $("add-panel").scrollIntoView({ block: "start" });
  $("f-client").focus({ preventScroll: true });
}
function closeForm() { $("add-panel").hidden = true; }
function formError(msg) { $("f-error").textContent = msg; $("f-error").hidden = false; }

$("add-form").addEventListener("submit", async e => {
  e.preventDefault();
  const client = $("f-client").value.trim();
  const ams = [...$("f-ams").querySelectorAll("input:checked")].map(i => i.value);
  const day = $("f-day").value, start = $("f-start").value, end = $("f-end").value;
  if (!client) return formError("Indiquez le client.");
  if (!ams.length) return formError("Cochez au moins un AM.");
  if (end && !start) return formError("Indiquez l'heure de début.");
  if (start && end && toMin(end) <= toMin(start)) return formError("L'heure de fin doit être après l'heure de début.");
  const contacts = [...$("f-contacts").querySelectorAll(".crow")].map(r => {
    const phone = r.querySelector(".cphone").value.trim();
    return { n: r.querySelector(".cname").value.trim(), r: r.querySelector(".crole").value.trim(), phone, nophone: r.dataset.nophone === "1" && !phone };
  }).filter(c => c.n);
  let status = $("f-status").value;
  if (!day && status === "ok") status = "jour";
  const rdv = { client, ams, day: day || null, start, end, window: $("f-window").value.trim(), status, contacts, note: $("f-note").value.trim() };

  const btn = $("f-submit");
  btn.disabled = true;
  try {
    if (editingId) await store.update(editingId, { ...rdv, updatedBy: who() });
    else await store.create({ ...rdv, createdBy: who() });
    closeForm();
    toast(editingId ? "Rendez-vous modifié" : "Rendez-vous ajouté");
    await refresh();
  } catch (err) {
    formError(err.status === 400 ? "Enregistrement refusé : " + err.message : "L'enregistrement a échoué. Vérifiez la connexion et réessayez.");
  } finally {
    btn.disabled = false;
  }
});

async function deleteMeeting(id) {
  try { await store.remove(id); toast("Rendez-vous supprimé"); await refresh(); }
  catch (e) { toast("Suppression impossible"); }
}

$("import-file").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const items = Array.isArray(data) ? data : Object.entries(data).map(([id, v]) => ({ id, ...v }));
    const n = await store.importMany(items.slice(0, 400));
    toast(n + " rendez-vous importés");
    await refresh();
  } catch (err) {
    toast("Import impossible : fichier invalide ou refusé");
  }
  e.target.value = "";
});

/* ---------- Navigation : accueil, profil, vues ---------- */
function showHome() { $("app").hidden = true; $("home").hidden = false; }
function showApp() {
  $("home").hidden = true; $("app").hidden = false;
  $("who").textContent = profile ? "Profil : " + amById[profile].name : "Vue d'ensemble";
}
function fromHash() {
  const h = location.hash.slice(1);
  view = teamView() ? (VIEWS.includes(h) ? h : "tous") : profile;
  render();
}
function chooseProfile(p) {
  profile = amById[p] ? p : null;
  try { profile ? localStorage.setItem(PROFILE_KEY, profile) : localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  showApp();
  const target = !profile || profile === "jc" ? "tous" : profile;
  if (location.hash === "#" + target) fromHash(); else location.hash = target;
  window.scrollTo(0, 0);
}
function backToHome() {
  closeForm();
  profile = null;
  try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  history.replaceState(null, "", location.pathname);
  showHome();
}

document.addEventListener("click", e => {
  const t = e.target;
  const pick = t.closest("[data-profile]"); if (pick) return chooseProfile(pick.dataset.profile);
  if (t.closest("#switch-btn")) return backToHome();
  const chip = t.closest(".chip-btn"); if (chip) { location.hash = chip.dataset.v; return; }
  const grp = t.closest("[data-group]"); if (grp) { groupMode = grp.dataset.group; render(); return; }
  const cp = t.closest(".copy"); if (cp) return copy(cp.dataset.copy, cp);
  const del = t.closest(".del");
  if (del) {
    if (del.dataset.armed) return deleteMeeting(del.dataset.del);
    del.dataset.armed = "1"; del.textContent = "Confirmer la suppression";
    setTimeout(() => { if (del.isConnected) { delete del.dataset.armed; del.textContent = "Supprimer"; } }, 4000);
    return;
  }
  const ed = t.closest(".edit");
  if (ed) { const m = meetings.find(x => x.id === ed.dataset.edit); if (m) openForm(m); return; }
  const x = t.closest(".crow .x");
  if (x) { x.parentElement.remove(); if (!$("f-contacts").children.length) contactRow(); return; }
  if (t.id === "add-open") return openForm();
  if (t.id === "add-cancel") return closeForm();
  if (t.id === "f-add-contact") return contactRow();
  if (t.id === "ask") return copy(askText(), t);
});

window.addEventListener("hashchange", () => {
  if (VIEWS.includes(location.hash.slice(1)) && $("app").hidden) showApp();
  fromHash();
});

/* ---------- Démarrage ---------- */
renderStatic();
if (store.mode === "local") {
  $("home-error").textContent = "Mode test : le serveur Scaleway n'est pas encore branché, les rendez-vous restent sur cet appareil.";
  $("home-error").hidden = false;
}
if (VIEWS.includes(location.hash.slice(1))) showApp();
else if (profile) { showApp(); history.replaceState(null, "", "#" + (profile === "jc" ? "tous" : profile)); }
else showHome();
fromHash();
refresh();

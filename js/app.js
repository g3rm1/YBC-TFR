/* Agenda des AM, Tech for Retail 2026.
   - Accueil : chacun choisit son prénom (pas de connexion).
   - Un AM voit ses rendez-vous ; Jean-Charles voit ceux de toute l'équipe (filtrable par personne).
   - Toucher un rendez-vous l'ouvre pour le modifier ou le supprimer.
   - Les rendez-vous passent par js/store.js (fonction Scaleway, ou appareil en mode test). */
import { AMS, COMPETITORS, PARTNERS, CONFS, BRANDS, STATUS } from "./data.js?v=20261128e";
import * as store from "./store.js?v=20261128e";

/* ---------- Utilitaires ---------- */
const $ = id => document.getElementById(id);
const amById = Object.fromEntries(AMS.map(a => [a.id, a]));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fmt = t => (t ? t.replace(":", "h").replace(/h00$/, "h") : "");
const PROFILE_KEY = "tfr-profile";
const REFRESH_MS = 20000;
const TABS = [
  { id: "cal", label: "Calendrier" },
  { id: "list", label: "Liste" },
  { id: "salon", label: "Salon" },
];
const DAY_COLS = [{ id: "lun", label: "Lun. 30" }, { id: "mar", label: "Mar. 1er" }];
const HOUR_PX = 60;   // hauteur d'une heure dans la grille

/* ---------- État ---------- */
let meetings = [];
let syncState = "loading";       // loading | ready | error
let profile = null;              // AM choisi sur l'accueil
let picked = new Set();         // vue de Jean-Charles : personnes affichées (vide = toute l'équipe)
let tab = "cal";
let editing = null;              // rendez-vous ouvert dans la fenêtre d'édition

try { const p = localStorage.getItem(PROFILE_KEY); if (amById[p]) profile = p; } catch (e) {}
const isTeam = () => profile === "jc";
// Personnes dont on affiche les rendez-vous ; null = toute l'équipe.
const shownAms = () => (!isTeam() ? [profile] : picked.size ? [...picked] : null);


/* ---------- Normalisation (les données viennent du réseau) ---------- */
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
    createdBy: str(d.createdBy, 40), updatedBy: str(d.updatedBy, 40),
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
setInterval(() => { if (store.mode === "remote" && !document.hidden && !$("sheet").open && !$("detail").open) refresh(); }, REFRESH_MS);
document.addEventListener("visibilitychange", () => { if (!document.hidden && store.mode === "remote") refresh(); });

/* ---------- Calculs ---------- */
function conflictsOf(m) {
  if (!m.day || !m.start || !m.end) return [];
  return meetings.filter(o => o !== m && o.day === m.day && o.start && o.end
    && o.ams.some(a => m.ams.includes(a))
    && toMin(m.start) < toMin(o.end) && toMin(o.start) < toMin(m.end)).map(o => o.client);
}
function mine() {
  const ams = shownAms();
  return ams ? meetings.filter(m => m.ams.some(a => ams.includes(a))) : meetings;
}
function inTab(list, t) {
  return list.filter(m => (t === "tbd" ? !m.day : m.day === t));
}
const byTime = (a, b) => toMin(a.sort) - toMin(b.sort) || (a.start ? 0 : 1) - (b.start ? 0 : 1);

/* ---------- Rendu ---------- */
function renderHeader() {
  const a = amById[profile];
  $("who").innerHTML = `<span class="swatch" style="--c:var(--am-${a.id})"></span>${esc(a.name)}`;
  const pick = $("am-filter");
  pick.hidden = !isTeam();
  if (isTeam()) {
    const count = id => meetings.filter(m => m.ams.includes(id)).length;
    pick.innerHTML = `<button type="button" data-pick="all" aria-pressed="${picked.size === 0}">Toute l'équipe<span class="n">${meetings.length}</span></button>` +
      AMS.map(x => `<button type="button" data-pick="${x.id}" aria-pressed="${picked.has(x.id)}"><span class="swatch" style="--c:var(--am-${x.id})"></span>${esc(x.name)}<span class="n">${count(x.id)}</span></button>`).join("");
  }
  $("tabs").innerHTML = TABS.map(t =>
    `<button role="tab" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.label}</button>`).join("");
}

function itemHtml(m) {
  const time = m.start
    ? `<div class="time">${fmt(m.start)}${m.end ? `<small>${fmt(m.end)}</small>` : ""}</div>`
    : `<div class="time loose">${esc(m.window || "À caler")}</div>`;
  const people = m.contacts.map(c => {
    const phone = c.phone ? ` · <a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>` : "";
    return esc(c.n) + (c.r ? ` (${esc(c.r)})` : "") + phone;
  }).join(", ");
  const flags = [];
  if (m.status !== "ok") flags.push(`<div class="flag${m.status === "incertain" ? " bad" : ""}">${STATUS[m.status][1]}</div>`);
  const clash = conflictsOf(m);
  if (clash.length) flags.push(`<div class="flag bad">Même horaire que ${esc(clash.join(", "))}</div>`);
  const others = isTeam() ? m.ams : m.ams.filter(a => a !== profile);
  const tags = others.map(a => `<span class="tag" style="--c:var(--am-${a})">${esc(amById[a].name)}</span>`).join("");
  return `<li class="item" data-open="${esc(m.id)}" tabindex="0" role="button" aria-label="Voir ${esc(m.client)}">
    ${time}
    <div class="main">
      <div class="client">${esc(m.client)}</div>
      ${people ? `<div class="meta">${people}</div>` : ""}
      ${m.note ? `<div class="meta">${esc(m.note)}</div>` : ""}
      ${flags.join("")}
    </div>
    <div class="side">${tags}<span class="chev" aria-hidden="true">›</span></div>
  </li>`;
}

/* Couleur d'un rendez-vous : celle de la personne affichée, sinon de la première personne. */
function colorOf(m) {
  const shown = shownAms();
  const a = (shown && m.ams.find(x => shown.includes(x))) || m.ams[0];
  return `var(--am-${a})`;
}

/* Place les rendez-vous qui se chevauchent côte à côte, comme Google Agenda. */
function layoutDay(list) {
  const evs = list.map(m => {
    const s = toMin(m.start);
    return { m, s, e: m.end ? toMin(m.end) : s + 60 };
  }).sort((a, b) => a.s - b.s || b.e - a.e);
  let group = [], groupEnd = -1;
  const flush = () => {
    const cols = [];
    group.forEach(ev => {
      let i = cols.findIndex(end => end <= ev.s);
      if (i < 0) { i = cols.length; cols.push(0); }
      cols[i] = ev.e; ev.col = i;
    });
    group.forEach(ev => (ev.cols = cols.length));
    group = [];
  };
  evs.forEach(ev => {
    if (group.length && ev.s >= groupEnd) flush();
    group.push(ev); groupEnd = Math.max(groupEnd, ev.e);
  });
  if (group.length) flush();
  return evs;
}

function calendarHtml(list) {
  const timed = list.filter(m => m.day && m.start);
  let h0 = 8, h1 = 19;
  timed.forEach(m => {
    h0 = Math.min(h0, Math.floor(toMin(m.start) / 60));
    h1 = Math.max(h1, Math.ceil((m.end ? toMin(m.end) : toMin(m.start) + 60) / 60));
  });
  const height = (h1 - h0) * HOUR_PX;
  const who = m => (isTeam() ? `<span class="ev-who">${m.ams.map(a => esc(amById[a].name)).join(", ")}</span>` : "");
  const tentative = m => (m.status !== "ok" ? " tentative" : "");

  const allday = DAY_COLS.map(d => {
    const loose = list.filter(m => m.day === d.id && !m.start).sort(byTime);
    return `<div class="ad">${loose.map(m =>
      `<button type="button" class="chip-ev${tentative(m)}" data-open="${esc(m.id)}" style="--c:${colorOf(m)}"><span class="ev-t">${esc(m.window || "À caler")}</span><b>${esc(m.client)}</b>${who(m)}</button>`).join("")}</div>`;
  }).join("");
  const hasLoose = list.some(m => m.day && !m.start);

  const hours = Array.from({ length: h1 - h0 + 1 }, (_, i) => `<span style="top:${i * HOUR_PX}px">${h0 + i}h</span>`).join("");
  const cols = DAY_COLS.map(d => {
    const evs = layoutDay(timed.filter(m => m.day === d.id));
    return `<div class="daycol">${evs.map(({ m, s, e, col, cols }) => {
      const top = ((s - h0 * 60) / 60) * HOUR_PX, h = Math.max(((e - s) / 60) * HOUR_PX - 2, 22);
      const when = fmt(m.start) + (m.end ? "–" + fmt(m.end) : "");
      return `<button type="button" class="ev${tentative(m)}${h < 44 ? " short" : ""}" data-open="${esc(m.id)}"
        style="top:${top}px;height:${h}px;left:calc(${col} * 100% / ${cols} + 2px);width:calc(100% / ${cols} - 4px);--c:${colorOf(m)}">
        <span class="ev-t">${when}</span><b>${esc(m.client)}</b>${who(m)}</button>`;
    }).join("")}</div>`;
  }).join("");

  return `<div class="cal">
    <div class="cal-row cal-head"><div></div>${DAY_COLS.map(d => `<div>${d.label}</div>`).join("")}</div>
    ${hasLoose ? `<div class="cal-row cal-allday"><div class="lbl">À caler</div>${allday}</div>` : ""}
    <div class="cal-row cal-body" style="height:${height + 12}px;--hr:${HOUR_PX}px">
      <div class="hours">${hours}</div>${cols}
    </div>
  </div>`;
}

function listHtml(list) {
  return [...DAY_COLS, { id: null, label: "Jour à définir" }].map(d => {
    const ms = list.filter(m => m.day === d.id).sort(byTime);
    if (!ms.length) return "";
    return `<h3 class="day-title">${d.id === "lun" ? "Lundi 30 novembre" : d.id === "mar" ? "Mardi 1er décembre" : d.label}</h3>
      <ol class="list">${ms.map(itemHtml).join("")}</ol>`;
  }).join("");
}

function renderAgenda() {
  const list = mine();
  const noDay = list.filter(m => !m.day).sort(byTime);
  $("view").innerHTML = !list.length ? "" : tab === "cal"
    ? calendarHtml(list) + (noDay.length ? `<h3 class="day-title">Jour à définir</h3><ol class="list">${noDay.map(itemHtml).join("")}</ol>` : "")
    : listHtml(list);
  const empty = $("empty");
  empty.hidden = list.length > 0;
  empty.textContent = syncState === "loading" ? "Chargement…" : "Aucun rendez-vous pour l'instant.";
  const missing = meetings.some(m => m.contacts.some(c => !c.phone && !c.nophone));
  $("tools").innerHTML =
    (missing ? `<button class="link" id="ask" type="button">Copier la liste des numéros manquants</button>` : "") +
    (syncState === "ready" && !meetings.length ? `<button class="link" id="import" type="button">Importer des rendez-vous (fichier .json)</button>` : "");
}

function renderStatus() {
  const el = $("status-line");
  const msg = store.mode === "local" ? "Mode test : les rendez-vous restent sur cet appareil."
    : syncState === "error" ? "Connexion au serveur impossible. Les rendez-vous affichés ne sont peut-être pas à jour." : "";
  el.textContent = msg;
  el.hidden = !msg;
}

function render() {
  if ($("app").hidden) return;
  renderHeader();
  renderStatus();
  const salon = tab === "salon";
  $("agenda").hidden = salon;
  $("salon").hidden = !salon;
  $("dock").hidden = salon;
  if (!salon) renderAgenda();
}

function renderSalon() {
  const row = (k, v, sub, r) => `<li>${k !== null ? `<span class="k">${esc(k)}</span>` : ""}<span class="v">${esc(v)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>${r ? `<span class="r">${esc(r)}</span>` : ""}</li>`;
  const present = list => list.filter(x => x.presence === "present");
  const absent = list => list.filter(x => x.presence !== "present").map(x => x.n).join(", ");
  const day = d => CONFS.filter(c => c.day === d).map(c => row(fmt(c.h), c.t, c.w)).join("");
  const sectors = [...new Set(BRANDS.map(b => b.s))];
  $("salon").innerHTML = `
    <h2>Concurrents présents</h2>
    <ul>${present(COMPETITORS).map(x => row(null, x.n, x.info, x.stand ? "Stand " + x.stand : "")).join("")}</ul>
    <p>Absents : ${esc(absent(COMPETITORS))}.</p>
    <h2>Partenaires</h2>
    <ul>${present(PARTNERS).map(x => row(null, x.n, x.info, x.stand ? "Stand " + x.stand : "")).join("")}</ul>
    <p>Pas exposants : ${esc(absent(PARTNERS))}.</p>
    <h2>Conférences clés</h2>
    <h3>Lundi 30 novembre</h3><ul>${day("lun")}</ul>
    <h3>Mardi 1er décembre</h3><ul>${day("mar")}</ul>
    <h2>Enseignes qui interviennent</h2>
    ${sectors.map(s => `<details><summary>${esc(s)}</summary><ul>${BRANDS.filter(b => b.s === s).map(b => row(null, b.e, b.w, b.c || "")).join("")}</ul></details>`).join("")}
    <p style="margin-top:16px">Source : techforretail.com, consulté le 26/11/2026.</p>`;
}

/* ---------- Fiche d'un rendez-vous (lecture seule) ---------- */
let viewing = null;
const DAY_LONG = { lun: "Lundi 30 novembre", mar: "Mardi 1er décembre" };

function openDetail(m) {
  viewing = m;
  const when = m.start ? fmt(m.start) + (m.end ? " – " + fmt(m.end) : "") : (m.window || "Heure à définir");
  $("d-when").textContent = (DAY_LONG[m.day] || "Jour à définir") + " · " + when;
  $("d-title").textContent = m.client;

  const parts = [];
  if (m.status !== "ok") parts.push(`<div class="alert${m.status === "incertain" ? " bad" : ""}">${STATUS[m.status][1]}</div>`);
  const clash = conflictsOf(m);
  if (clash.length) parts.push(`<div class="alert bad">Même horaire que ${esc(clash.join(", "))}</div>`);

  parts.push(`<section class="d-sec"><h3>Qui y va</h3><div class="d-who">${
    m.ams.map(a => `<span class="tag" style="--c:var(--am-${a})">${esc(amById[a].name)}</span>`).join("")}</div></section>`);

  if (m.contacts.length) {
    parts.push(`<section class="d-sec"><h3>Interlocuteurs</h3><div>${m.contacts.map(c => {
      const tel = c.phone
        ? `<div class="tel"><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a><button type="button" data-copy="${esc(c.phone)}">Copier</button></div>`
        : c.nophone ? "" : `<div class="none">Numéro à récupérer</div>`;
      return `<div class="person"><div class="nm">${esc(c.n)}</div>${c.r ? `<div class="rl">${esc(c.r)}</div>` : ""}${tel}</div>`;
    }).join("")}</div></section>`);
  }
  if (m.note) parts.push(`<section class="d-sec"><h3>Note</h3><p>${esc(m.note)}</p></section>`);
  const by = m.updatedBy ? "Modifié par " + m.updatedBy : m.createdBy ? "Ajouté par " + m.createdBy : "";
  if (by) parts.push(`<p class="d-foot">${esc(by)}</p>`);

  $("d-body").innerHTML = parts.join("");
  $("detail").showModal();
}
function closeDetail() { $("detail").close(); }

/* ---------- Fenêtre d'édition ---------- */
function contactRow(c = {}) {
  const row = document.createElement("div");
  row.className = "contact";
  row.innerHTML = `<input class="input name" aria-label="Nom" placeholder="Nom" autocomplete="off">
    <input class="input phone" aria-label="Téléphone" placeholder="Téléphone" inputmode="tel" autocomplete="off">
    <button type="button" class="rm" aria-label="Retirer cet interlocuteur">×</button>
    <input class="input role" aria-label="Fonction" placeholder="Fonction (facultatif)" autocomplete="off">`;
  row.querySelector(".name").value = c.n || "";
  row.querySelector(".phone").value = c.phone || "";
  row.querySelector(".role").value = c.r || "";
  if (c.nophone) row.dataset.nophone = "1";
  $("f-contacts").appendChild(row);
}

function openSheet(m) {
  editing = m || null;
  $("form").reset();
  $("sheet-title").textContent = m ? "Modifier le rendez-vous" : "Nouveau rendez-vous";
  $("f-submit").textContent = m ? "Enregistrer les modifications" : "Ajouter";
  const del = $("f-delete");
  del.hidden = !m; delete del.dataset.armed; del.textContent = "Supprimer";

  const selected = m ? m.ams : (shownAms() || [profile]);
  $("f-ams").innerHTML = AMS.map(a =>
    `<label><input type="checkbox" value="${a.id}" ${selected.includes(a.id) ? "checked" : ""}><span>${esc(a.name)}</span></label>`).join("");
  $("f-contacts").innerHTML = "";
  (m && m.contacts.length ? m.contacts : [{}]).forEach(c => contactRow(c));

  const day = m ? m.day || "" : "lun";
  document.querySelector(`input[name="day"][value="${day}"]`).checked = true;
  if (m) {
    $("f-client").value = m.client;
    $("f-start").value = m.start; $("f-end").value = m.end;
    $("f-window").value = m.window; $("f-status").value = m.status; $("f-note").value = m.note;
  }
  $("f-error").hidden = true;
  $("sheet").showModal();
  if (!m) $("f-client").focus();
}
function closeSheet() { $("sheet").close(); }
function formError(msg) { $("f-error").textContent = msg; $("f-error").hidden = false; }

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const client = $("f-client").value.trim();
  const ams = [...$("f-ams").querySelectorAll("input:checked")].map(i => i.value);
  const day = document.querySelector('input[name="day"]:checked')?.value || "";
  const start = $("f-start").value, end = $("f-end").value;
  if (!client) return formError("Indiquez le client.");
  if (!ams.length) return formError("Choisissez au moins une personne.");
  if (end && !start) return formError("Indiquez l'heure de début.");
  if (start && end && toMin(end) <= toMin(start)) return formError("L'heure de fin doit être après l'heure de début.");
  const contacts = [...$("f-contacts").querySelectorAll(".contact")].map(r => {
    const phone = r.querySelector(".phone").value.trim();
    return { n: r.querySelector(".name").value.trim(), r: r.querySelector(".role").value.trim(), phone, nophone: r.dataset.nophone === "1" && !phone };
  }).filter(c => c.n);
  let status = $("f-status").value;
  if (!day && status === "ok") status = "jour";
  const rdv = {
    client, ams, day: day || null, start, end, window: $("f-window").value.trim(), status, contacts,
    note: $("f-note").value.trim(), seed: editing ? editing.seed : false, alert: editing ? editing.alert : false,
  };
  const by = amById[profile].name;
  const btn = $("f-submit");
  btn.disabled = true;
  try {
    if (editing) await store.update(editing.id, { ...rdv, updatedBy: by });
    else await store.create({ ...rdv, createdBy: by });
    const wasEdit = !!editing;
    closeSheet();
    toast(wasEdit ? "Modifications enregistrées" : "Rendez-vous ajouté");
    await refresh();
  } catch (err) {
    formError(err.status === 400 ? "Refusé : " + err.message : "Enregistrement impossible. Vérifiez la connexion et réessayez.");
  } finally {
    btn.disabled = false;
  }
});

$("f-delete").addEventListener("click", async e => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Confirmer la suppression"; return; }
  try { await store.remove(editing.id); closeSheet(); toast("Rendez-vous supprimé"); await refresh(); }
  catch (err) { formError("Suppression impossible. Réessayez."); }
});

$("import-file").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const n = await store.importMany(Array.isArray(data) ? data.slice(0, 400) : []);
    toast(n + " rendez-vous importés");
    await refresh();
  } catch (err) {
    toast("Import impossible : fichier invalide");
  }
});

/* ---------- Petits outils ---------- */
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}
function missingText() {
  const byClient = {};
  meetings.forEach(m => m.contacts.forEach(c => {
    if (!c.nophone && !c.phone) (byClient[m.client] = byClient[m.client] || new Set()).add(c.n);
  }));
  return "Numéros à retrouver pour Tech for Retail :\n\n" +
    Object.entries(byClient).map(([cl, s]) => `• ${cl} : ${[...s].join(", ")}`).join("\n");
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copié"); }
  catch (e) { window.prompt("Copiez le texte :", text); }
}

/* ---------- Navigation ---------- */
function showHome() {
  $("app").hidden = true; $("home").hidden = false;
  history.replaceState(null, "", location.pathname);
}
function showApp() {
  $("home").hidden = true; $("app").hidden = false;
  history.replaceState(null, "", "#" + profile);
  window.scrollTo(0, 0);
  render();
}
function choose(p) {
  profile = p; picked = new Set();
  try { localStorage.setItem(PROFILE_KEY, p); } catch (e) {}
  showApp();
}

$("profiles").innerHTML = AMS.map(a =>
  `<li><button type="button" data-profile="${a.id}"><span class="swatch" style="--c:var(--am-${a.id})"></span>${esc(a.name)}<span class="chev">›</span></button></li>`).join("");

document.addEventListener("click", e => {
  const t = e.target;
  const p = t.closest("[data-profile]"); if (p) return choose(p.dataset.profile);
  if (t.closest("#back")) { profile = null; try { localStorage.removeItem(PROFILE_KEY); } catch (_) {} return showHome(); }
  const tb = t.closest("[data-tab]"); if (tb) { tab = tb.dataset.tab; window.scrollTo(0, 0); return render(); }
  if (t.closest("#add")) return openSheet();
  if (t.closest("#close")) return closeSheet();
  if (t.closest("#f-add-contact")) return contactRow();
  const rm = t.closest(".contact .rm");
  if (rm) { rm.parentElement.remove(); if (!$("f-contacts").children.length) contactRow(); return; }
  if (t.closest("#ask")) return copy(missingText());
  if (t.closest("#import")) return $("import-file").click();
  if (t.closest("a[href^='tel:']")) return;            // appeler sans ouvrir la fiche
  const it = t.closest("[data-open]");
  if (it) { const m = meetings.find(x => x.id === it.dataset.open); if (m) openDetail(m); return; }
  if (t.closest("#d-close") || t.closest("#d-close2")) return closeDetail();
  if (t.closest("#d-edit")) { const m = viewing; closeDetail(); return openSheet(m); }
  const cp = t.closest("[data-copy]"); if (cp) return copy(cp.dataset.copy);
});
document.addEventListener("keydown", e => {
  const it = e.target.closest && e.target.closest("li[data-open]");
  if (it && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); it.click(); }
});
$("am-filter").addEventListener("click", e => {
  const b = e.target.closest("[data-pick]");
  if (!b) return;
  const id = b.dataset.pick;
  if (id === "all") picked.clear();
  else if (picked.has(id)) picked.delete(id);
  else picked.add(id);
  if (picked.size === AMS.length) picked.clear();   // tout le monde coché = toute l'équipe
  render();
});
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) closeSheet(); });   // clic hors de la fenêtre
$("detail").addEventListener("click", e => { if (e.target === $("detail")) closeDetail(); });

/* ---------- Démarrage ---------- */
renderSalon();
if (store.mode === "local") {
  $("home-notice").textContent = "Mode test : le serveur n'est pas encore branché, les rendez-vous restent sur cet appareil.";
  $("home-notice").hidden = false;
}
const fromLink = location.hash.slice(1);
if (amById[fromLink]) choose(fromLink);
else if (profile) showApp();
else showHome();
refresh();

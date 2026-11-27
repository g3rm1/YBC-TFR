// Firebase est chargé plus bas, à la demande : si le réseau le bloque, l'écran d'accueil fonctionne quand même.
const FB="https://www.gstatic.com/firebasejs/10.12.2/";
let collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, writeBatch;
import { firebaseConfig } from "./firebase-config.js";

/* =====================================================================
   Agenda AM Tech for Retail 2026
   - Pas de connexion : chacun choisit son prénom sur l'écran d'accueil.
   - Les rendez-vous et contacts vivent dans Firestore (collection "rdv"),
     pas dans ce dépôt public. Règles : voir firestore.rules.
   ===================================================================== */
const PHONES = {};

/* 2. AM */
const AMS = [
  {id:"william",   name:"William",     presence:"Présent lundi et mardi, journée complète."},
  {id:"thibault", name:"Thibault F", presence:"Rendez-vous pas encore partagés."},
  {id:"camille",  name:"Camille",    presence:"Présente à partir de lundi 11h30."},
  {id:"luisa",    name:"Luisa",      presence:"Rendez-vous lundi et mardi."},
  {id:"jc",       name:"JC",         presence:"Voit les rendez-vous de toute l'équipe."},
  {id:"anna",     name:"Anna",       presence:"Profil de test."}
];

/* 3. RENDEZ-VOUS : stockés dans Firestore (collection "rdv"), jamais dans ce dépôt public. */
const MEETINGS = [];

/* 4. CONCURRENTS / PARTENAIRES
   presence : "present" | "absent" | "verifier" ; stand : "H32" etc. */
const COMPETITORS = [
  {n:"Idelink", presence:"present", stand:"H39"},
  {n:"LumApps", presence:"present", stand:"L84", info:"Sponsor silver"},
  {n:"Beedeez", presence:"present", stand:"J40", info:"Julien Huelvan (CEO) intervient"},
  {n:"Easypicky", presence:"present", stand:"K16", info:"Marine Bibal (fondatrice) intervient"},
  {n:"Cegid", presence:"present", stand:"C51"},
  {n:"Alphalyr", presence:"present", stand:"K09", info:"Bertrand Fredenucci (CEO) intervient"},
  {n:"NoStress", presence:"present", stand:"M48"},
  {n:"Zebra Technologies", presence:"present", stand:"C07", info:"Stand partagé avec Nedap"},
  {n:"Teach on Mars", presence:"absent"},
  {n:"Circa", presence:"absent"},
  {n:"Blink", presence:"absent"},
  {n:"Trans Retail", presence:"absent"},
  {n:"Steeple", presence:"absent"},
  {n:"Learning Lab", presence:"absent"},
  {n:"360Learning", presence:"absent"}
];
const PARTNERS = [
  {n:"Timeskipper", presence:"present", stand:"F13", info:"Pierre-Yves Blanchard intervient"},
  {n:"Skeepers (Avis Vérifiés)", presence:"present", stand:"G32", info:"Si c'est eux qu'on visait par « skeepers »"},
  {n:"Accenture", presence:"present", stand:"C72", info:"Sponsor platinum, départ des Retail Tours ; talks lun 11h35 et mar 14h40"},
  {n:"Capgemini", presence:"absent", info:"Pas exposant"},
  {n:"Wefix", presence:"absent", info:"Pas exposant ; rendez-vous avec Jeremy Delgery à caler avec JC"}
];

/* 5. CONFÉRENCES CLÉS */
const CONFS = [
  {day:"lun", h:"09:20", t:"Keynote d'ouverture", w:"Alexandre Bompard, PDG Carrefour"},
  {day:"lun", h:"10:00", t:"Keynote L'Oréal", w:"Delphine Viguier-Hovasse, Chief Innovation Officer"},
  {day:"lun", h:"11:35", t:"La prochaine révolution du retail commence par le magasin", w:"Auchan Retail (G. Darrasse, C. Sanlis), Vusion, Accenture"},
  {day:"lun", h:"12:25", t:"Le luxe réinventé par la tech", w:"Carita, L'Oréal, Publicis Luxe"},
  {day:"lun", h:"16:20", t:"Keynote OpenAI x L'Oréal", w:"Diane Esslinger, Jean-Paul Paoli"},
  {day:"mar", h:"09:40", t:"Achats augmentés", w:"Carrefour (E. Grenier), L'Oréal, Artefact"},
  {day:"mar", h:"11:35", t:"Keynote ADEO", w:"Michelle Lamberti, Chief Omnicommerce Officer"},
  {day:"mar", h:"12:40", t:"Le magasin augmenté", w:"Carrefour (M. Á. González Gisbert), Vusion, Wifirst"},
  {day:"mar", h:"14:40", t:"Accenture x Anthropic", w:"Michael Rehfeld, Matthieu Leroux"},
  {day:"mar", h:"15:15", t:"Keynote LVMH", w:"Franck Le Moal, Group IT Director"},
  {day:"mar", h:"15:50", t:"Donnée produit et commerce augmenté par l'IA", w:"Carrefour (G. Fraisse), Mirakl, GS1"}
];

/* 6. ENSEIGNES INTERVENANTES (rdv:true = rendez-vous déjà prévu) */
const BRANDS = [
  {s:"Alimentaire", e:"Carrefour", w:"A. Bompard, E. Grenier, M. Á. González Gisbert, G. Fraisse, A. Annon, F. Cuvelier, D. Pierre, R. Lesieur", c:"Lun 9h20 · Mar 9h40, 12h40, 15h50", rdv:true},
  {s:"Alimentaire", e:"Auchan Retail", w:"Guillaume Darrasse (DG), Clémence Sanlis", c:"Lun 11h35"},
  {s:"Alimentaire", e:"Intermarché", w:"Joffrey Lahaye, Mélanie Bellard, J.-B. Lacroix (adhérents)", rdv:true},
  {s:"Alimentaire", e:"E.Leclerc", w:"Marie-Blanche Debert (DG centre Attin)"},
  {s:"Alimentaire", e:"Coopérative U", w:"Frédéric Prigent (retail media)"},
  {s:"Alimentaire", e:"Picard", w:"Emmanuelle Bach Donnard, David Gosse, Cédric Adelaide"},
  {s:"Alimentaire", e:"Grupo Dia · Mercadona", w:"Martín Tolcachir (CEO) · Fredy El Hakim", c:"Lun 14h05"},
  {s:"Alimentaire", e:"Metro AG", w:"Tareq Sehwail"},
  {s:"Alimentaire", e:"La Vie Claire", w:"Victor Tribouillard"},
  {s:"Luxe & beauté", e:"L'Occitane en Provence", w:"Dorian Candavoine (Dir. eCommerce EMEA)"},
  {s:"Luxe & beauté", e:"L'Oréal", w:"D. Viguier-Hovasse, N. Cabut, J.-P. Paoli, D. Seh, B. Bressand-Sussfeld", c:"Lun 10h00, 12h25, 16h20 · Mar 9h40"},
  {s:"Luxe & beauté", e:"LVMH · Louis Vuitton", w:"Franck Le Moal, Gonzague de Pirey · Mickaël Maillot", c:"Mar 15h15"},
  {s:"Luxe & beauté", e:"Chanel", w:"Nicolas Gauthier"},
  {s:"Luxe & beauté", e:"Tiffany & Co", w:"Inga Hofmann", rdv:true},
  {s:"Luxe & beauté", e:"Guerlain", w:"Victoire Delvert, Chloé Rosay"},
  {s:"Luxe & beauté", e:"Sephora", w:"Nadia Foundou, Isabelle Martinez"},
  {s:"Luxe & beauté", e:"Estée Lauder Companies", w:"Nadine Graf (Pdte Europe)", c:"Mar 10h30"},
  {s:"Luxe & beauté", e:"Carita", w:"Elise Ducret", c:"Lun 12h25"},
  {s:"Luxe & beauté", e:"Clarins · Marionnaud", w:"Ludovic Provoost · Charles Libault"},
  {s:"Luxe & beauté", e:"Diptyque · Rimowa · Swarovski", w:"Eugénie Samama · Hélène Tordeur · Olivia Moreau"},
  {s:"Luxe & beauté", e:"Moët Hennessy", w:"Salah Alaoui"},
  {s:"Mode & sport", e:"Decathlon", w:"Vincent Samba, Raphael Trentesaux, Thomas Audenaert, Ruoyang Fumery"},
  {s:"Mode & sport", e:"Kiabi", w:"Adélaïde Vallée (innovation)"},
  {s:"Mode & sport", e:"Galeries Lafayette", w:"Béatrice Mouchet (SI magasin)"},
  {s:"Mode & sport", e:"Courir", w:"Graziella Kaeuffer"},
  {s:"Mode & sport", e:"Promod · The Kooples · SMCP", w:"Claire Thelliez · Arnaud Reytan (Pdt) · Maxime Curci"},
  {s:"Mode & sport", e:"Converse · Boardriders · Serge Blanco", w:"Marie-Pierre Renucci · Nur Ghossien · Adrian Palumbo"},
  {s:"Mode & sport", e:"Vestiaire Collective", w:"Bernard Osta (CEO)", c:"Lun 11h15"},
  {s:"Maison & spécialisé", e:"ADEO · Leroy Merlin", w:"Michelle Lamberti, K. Osipova, F. Malgorn · Leila Ikni", c:"Mar 11h35"},
  {s:"Maison & spécialisé", e:"Weldom", w:"Sylvain Vandenbussche (Dir. réseaux et opérations)"},
  {s:"Maison & spécialisé", e:"Boulanger", w:"Mickael Stephan (exploitation omnicanale), Céline Pollet, Thomas Dejardin"},
  {s:"Maison & spécialisé", e:"Fnac-Darty", w:"Xavier Vercelletto (RSE)", c:"Lun 15h30"},
  {s:"Maison & spécialisé", e:"Kingfisher · Otto", w:"Helene Trad · Markus Vones"},
  {s:"Maison & spécialisé", e:"Lagardère Travel Retail", w:"Qihua Wang (EVP Strategy & AI)"},
  {s:"Maison & spécialisé", e:"King Jouet · Vertbaudet · La Redoute", w:"Eva Ulysse · Cecilia Yea · Clothilde Wacongne"},
  {s:"Marques", e:"LEGO", w:"Sylvain Munnier (DG France)", c:"Mar 13h30"},
  {s:"Marques", e:"Danone", w:"Juergen Esser (Deputy CEO)", c:"Lun 10h20"},
  {s:"Marques", e:"Mars · Mondelez · Lactalis", w:"N. Delabrouille · V. Paget · A. Devaux"},
  {s:"Marques", e:"Groupe SEB · Groupe Bel", w:"Guillaume Machy · Camille Lecointe"}
];

/* ===================================================================== */
const DAYS = [{id:"lun", label:"Lundi 30 nov."},{id:"mar", label:"Mardi 1er déc."},{id:null, label:"Jour à confirmer"}];
const STATUS = {ok:["ok","Confirmé"], heure:["warn","Heure à confirmer"], incertain:["bad","Présence incertaine"], jour:["warn","Jour à confirmer"]};
const PRES = {present:["ok","Présent"], absent:["bad","Absent"], verifier:["warn","À vérifier"]};
const amById = Object.fromEntries(AMS.map(a=>[a.id,a]));
const esc = s => String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const toMin = t => { const [h,m]=t.split(":").map(Number); return h*60+m; };
const fmt = t => t ? t.replace(":", "h").replace(/h00$/,"h") : "";
const phoneOf = c => c.nophone ? null : (c.phone || PHONES[c.n] || "");
const VIEWS = ["tous", ...AMS.map(a=>a.id)];
let view = "tous";
let groupMode = "jour";   // vue d'ensemble : "jour" ou "am"

/* conflits : mêmes AM, même jour, heures fixes qui se chevauchent */
let ADDED = [];   // rendez-vous ajoutés depuis la page (base partagée)
const allMeetings = () => [...MEETINGS, ...ADDED];
function computeConflicts(){
const L=allMeetings();
L.forEach(m=>m.conflicts=[]);
for (let i=0;i<L.length;i++) for (let j=i+1;j<L.length;j++){
  const a=L[i], b=L[j];
  if(!a.day||a.day!==b.day||!a.start||!b.start||!a.end||!b.end) continue;
  const shared=a.ams.filter(x=>b.ams.includes(x)); if(!shared.length) continue;
  if(toMin(a.start)<toMin(b.end) && toMin(b.start)<toMin(a.end)){
    const who=shared.map(x=>amById[x].name).join(", ");
    a.conflicts.push(`${who} : chevauche ${b.client}`); b.conflicts.push(`${who} : chevauche ${a.client}`);
  }
}
}

function visible(){ const L=allMeetings(); return view==="tous" ? L : L.filter(m=>m.ams.includes(view)); }

function renderFilters(){
  document.getElementById("filters").innerHTML = VIEWS.map(v=>{
    const a=amById[v]; const L=allMeetings(); const n = v==="tous"?L.length:L.filter(m=>m.ams.includes(v)).length;
    return `<button class="chip-btn" data-v="${v}" aria-pressed="${v===view}">${a?`<span class="dot" style="--c:var(--am-${v})"></span>${esc(a.name)}`:"Vue d'ensemble"}<span class="n">${n}</span></button>`;
  }).join("");
}

function renderImport(){
  const box=$("import-box"); if(box) box.hidden = !(dbState==="ready" && ADDED.length===0);
}

function renderKpis(){
  const list=visible(), people=list.flatMap(m=>m.contacts.filter(c=>!c.nophone));
  const missing=people.filter(c=>!phoneOf(c)).length;
  const tbc=list.filter(m=>m.status!=="ok").length;
  document.getElementById("kpis").innerHTML =
    `<div class="kpi"><b>${list.length}</b><span>rendez-vous</span></div>`+
    `<div class="kpi${tbc?" alert":""}"><b>${tbc}</b><span>à confirmer</span></div>`+
    `<div class="kpi${missing?" alert":""}"><b>${missing}/${people.length}</b><span>numéros manquants</span></div>`;
}

function renderBanner(){
  const el=document.getElementById("banner");
  const a=amById[view];
  el.innerHTML = a
    ? `<h2><span class="dot" style="--c:var(--am-${a.id})"></span>${esc(a.name)}</h2><p>${esc(a.presence)}</p>`
    : `<h2>Vue d'ensemble</h2><p>Tous les rendez-vous de l'équipe.</p>
       <div class="seg" role="group" aria-label="Regrouper"><button class="seg-btn" data-group="jour" aria-pressed="${groupMode==="jour"}">Par jour</button><button class="seg-btn" data-group="am" aria-pressed="${groupMode==="am"}">Par AM</button></div>`;
  const canAdd = dbState!=="off" && canWrite!==false;
  el.innerHTML += `<div class="actions">${canAdd?`<button class="btn primary" id="add-open">+ Nouveau rendez-vous</button>`:""}<button class="btn" id="ask">Copier la demande de numéros pour JC</button></div>`;
  const msg = dbState==="slow" ? "Les rendez-vous ajoutés depuis la page ne sont pas encore chargés. Vérifiez votre connexion."
    : local ? "Mode test : les rendez-vous sont enregistrés seulement sur cet appareil, tant que Firebase n'est pas branché."
    : dbState==="off" ? "Les rendez-vous n'ont pas pu être chargés. Rechargez la page."
    : "";
  if(msg) el.innerHTML += `<p class="sync">${esc(msg)}</p>`;
}

function card(m, showDay){
  const [cls,label]=STATUS[m.status];
  const dayLbl = showDay ? `<div class="dlabel">${m.day==="lun"?"Lun. 30":m.day==="mar"?"Mar. 1er":"Jour ?"}</div>` : "";
  const time = dayLbl + (m.start
    ? `<div class="s">${fmt(m.start)}</div>${m.end?`<div class="e">${fmt(m.end)}</div>`:""}`
    : `<div class="fuzzy">${esc(m.fuzzy)}</div><div class="e">${esc(m.window)}</div>`);
  const ams = m.ams.map(x=>`<span class="am-tag" style="--c:var(--am-${x})"><span class="dot"></span>${esc(amById[x].name)}</span>`).join("");
  const contacts = m.contacts.map(c=>{
    const p=phoneOf(c);
    const phone = c.nophone ? "" : p
      ? `<span class="c-phone"><span class="num">${esc(p)}</span><button class="copy" data-copy="${esc(p)}">Copier</button></span>`
      : `<span class="c-phone"><span class="missing">N° à récupérer</span></span>`;
    return `<li><span class="c-name">${esc(c.n)}</span>${c.r?`<span class="c-role">${esc(c.r)}</span>`:""}${phone}</li>`;
  }).join("");
  const notes = [
    ...m.conflicts.map(t=>`<div class="note bad">Conflit · ${esc(t)}</div>`),
    m.note?`<div class="note${m.alert?" bad":""}">${esc(m.note)}</div>`:""
  ].join("");
  return `<article class="mtg${m.conflicts.length||m.alert?" conflict":""}">
    <div class="time">${time}</div>
    <div class="body">
      <div class="row1"><h3>${esc(m.client)}</h3>${m.added&&!m.seed?`<span class="pill new">Ajouté</span>`:""}<span class="pill ${cls}">${label}</span></div>
      <div class="ams">${ams}</div>
      <ul class="contacts">${contacts}</ul>${notes}
      ${m.added&&(db||local)?`<div class="card-actions"><button class="edit" data-edit="${esc(m.id)}">Modifier</button><button class="del" data-del="${esc(m.id)}">Supprimer</button></div>`:""}
    </div></article>`;
}

function renderByAm(){
  const list=allMeetings();
  const dayIdx=d=>d==="lun"?0:d==="mar"?1:2;
  document.getElementById("days").innerHTML = AMS.map(a=>{
    const ms=list.filter(m=>m.ams.includes(a.id)).sort((x,y)=>dayIdx(x.day)-dayIdx(y.day)||toMin(x.sort)-toMin(y.sort));
    const body = ms.length ? ms.map(m=>card(m,true)).join("") : `<div class="empty">Aucun rendez-vous.</div>`;
    return `<section class="day"><div class="day-head"><h2><span class="dot" style="--c:var(--am-${a.id})"></span> ${esc(a.name)}</h2><span>${ms.length} rdv</span></div>${body}</section>`;
  }).join("");
}

function renderDays(){
  if(view==="tous" && groupMode==="am") return renderByAm();
  const list=visible();
  document.getElementById("days").innerHTML = DAYS.map(d=>{
    const ms=list.filter(m=>m.day===d.id);
    if(d.id===null && !ms.length) return "";
    const fixed=ms.filter(m=>m.start).sort((a,b)=>toMin(a.start)-toMin(b.start));
    const flex=ms.filter(m=>!m.start).sort((a,b)=>toMin(a.sort)-toMin(b.sort));
    let body="";
    if(!ms.length) body=`<div class="empty">${dbState==="loading"&&!ADDED.length?"Chargement des rendez-vous…":view==="thibault"?"En attente des rendez-vous de Thibault F.":"Aucun rendez-vous ce jour."}</div>`;
    if(fixed.length) body+=`<div class="group-label">Heure fixée</div>`+fixed.map(card).join("");
    if(flex.length) body+=`<div class="group-label">Créneau à caler</div>`+flex.map(card).join("");
    return `<section class="day"><div class="day-head"><h2>${d.label}</h2><span>${ms.length} rdv</span></div>${body}</section>`;
  }).join("");
}

function renderWatch(){
  const rows = list => `<tr><th>Société</th><th>Présence</th><th>Stand</th></tr>` + list.map(x=>{
    const [cls,label]=PRES[x.presence];
    return `<tr><td>${esc(x.n)}${x.info?`<small>${esc(x.info)}</small>`:""}</td><td><span class="pill ${cls}">${label}</span></td><td class="stand">${esc(x.stand||"–")}</td></tr>`;
  }).join("");
  document.getElementById("t-comp").innerHTML=rows(COMPETITORS);
  document.getElementById("t-part").innerHTML=rows(PARTNERS);

  document.getElementById("confs").innerHTML = DAYS.filter(d=>d.id).map(d=>
    `<section class="day"><div class="day-head"><h2>${d.label}</h2><span>${CONFS.filter(c=>c.day===d.id).length} talks</span></div><div>`+
    CONFS.filter(c=>c.day===d.id).map(c=>`<div class="conf"><span class="h">${fmt(c.h)}</span><span class="t">${esc(c.t)}</span><span class="who">${esc(c.w)}</span></div>`).join("")+
    `</div></section>`).join("");

  const sectors=[...new Set(BRANDS.map(b=>b.s))];
  document.getElementById("brands").innerHTML = sectors.map(s=>
    `<div class="tbl-wrap"><h3>${esc(s)}</h3><table><tr><th>Enseigne</th><th>Intervenants</th><th>Créneau</th></tr>`+
    BRANDS.filter(b=>b.s===s).map(b=>`<tr><td><strong>${esc(b.e)}</strong>${b.rdv?`<span class="pill ok">RDV prévu</span>`:""}</td><td>${esc(b.w)}</td><td class="stand">${esc(b.c||"–")}</td></tr>`).join("")+
    `</table></div>`).join("");
}

function askText(){
  const byClient={};
  allMeetings().forEach(m=>m.contacts.forEach(c=>{ if(!c.nophone && !phoneOf(c)) (byClient[m.client]=byClient[m.client]||new Set()).add(c.n); }));
  return "Salut JC, peux-tu me retrouver dans Salesforce les numéros de ces contacts pour Tech for Retail ?\n\n" +
    Object.entries(byClient).map(([cl,s])=>`• ${cl} : ${[...s].join(", ")}`).join("\n");
}

function toast(msg){
  const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t);
  setTimeout(()=>t.remove(),1800);
}
function copy(text, anchor){
  const fallback=()=>{
    let ta=anchor.parentElement.querySelector("textarea.fallback");
    if(!ta){ ta=document.createElement("textarea"); ta.className="fallback"; ta.readOnly=true; anchor.parentElement.appendChild(ta); }
    ta.value=text; ta.focus(); ta.select(); toast("Texte sélectionné : copiez-le avec Ctrl/Cmd + C");
  };
  try{ navigator.clipboard.writeText(text).then(()=>toast("Copié"), fallback); }catch(e){ fallback(); }
}

/* ---------- Ajout de rendez-vous (base partagée de la page) ---------- */
let db=null, canWrite=true, dbState="loading", unsub=null, local=false;
const LOCAL_KEY="tfr-local-rdv";
function localLoad(){ try{ const v=JSON.parse(localStorage.getItem(LOCAL_KEY)||"[]"); return Array.isArray(v)?v:[]; }catch(e){ return []; } }
function localSave(list){ try{ localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); }catch(e){ toast("Enregistrement local impossible sur ce navigateur"); } }
function localRefresh(){ ADDED=localLoad().map(d=>normalize({id:d.id, data:()=>d})).filter(Boolean); dbState="ready"; render(); }
async function saveMeeting(id, payload){
  const now=new Date().toISOString();
  if(local){
    const L=localLoad();
    if(id){ const i=L.findIndex(x=>x.id===id); if(i>=0) L[i]={...L[i], ...payload, updatedBy:currentEmail(), updatedAt:now}; }
    else L.push({id:"l"+Date.now().toString(36), ...payload, createdBy:currentEmail(), createdAt:now});
    localSave(L); localRefresh(); return;
  }
  if(id) await updateDoc(doc(db,"rdv",id), {...payload, updatedBy:currentEmail(), updatedAt:now});
  else await addDoc(collection(db,"rdv"), {...payload, createdBy:currentEmail(), createdAt:now});
}
const $ = id => document.getElementById(id);

function normalize(doc){
  const d=doc.data(); if(!d) return null;
  const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
  const t=v=>typeof v==="string"&&/^\d{2}:\d{2}$/.test(v)?v:"";
  const start=t(d.start), end=t(d.end), w=str(d.window,60);
  const ams=Array.isArray(d.ams)?d.ams.filter(a=>typeof a==="string"&&amById[a]):[];
  const contacts=Array.isArray(d.contacts)?d.contacts.slice(0,12).map(c=>({n:str(c&&c.n,120), r:str(c&&c.r,120), phone:str(c&&c.phone,40), nophone:!!(c&&c.nophone)})).filter(c=>c.n):[];
  return {id:doc.id, added:true, seed:!!d.seed, alert:!!d.alert, day:(d.day==="lun"||d.day==="mar")?d.day:null,
    start:start||undefined, end:start&&end?end:null, fuzzy:"À caler", window:w||"Heure à définir", sort:sortKey(start,w),
    client:str(d.client,120)||"Sans nom", ams:ams.length?ams:["jc"], status:STATUS[d.status]?d.status:"ok",
    contacts, note:str(d.note,300)};
}
function sortKey(start,w){
  if(start) return start;
  const m=/(\d{1,2})\s*h\s*(\d{2})?/i.exec(w||"");
  if(m) return m[1].padStart(2,"0")+":"+(m[2]||"00");
  if(/matin/i.test(w||"")) return "11:30";
  if(/apr[eè]s/i.test(w||"")) return "14:00";
  return "23:59";
}

let editingId=null;
function contactRow(c){
  c=c||{};
  const row=document.createElement("div"); row.className="crow";
  row.innerHTML=`<input class="cname" aria-label="Nom de l'interlocuteur" placeholder="Nom" autocomplete="off">
    <input class="crole" aria-label="Fonction" placeholder="Fonction" autocomplete="off">
    <input class="cphone" aria-label="Téléphone" placeholder="Téléphone" inputmode="tel" autocomplete="off">
    <button type="button" class="x" aria-label="Retirer cet interlocuteur">×</button>`;
  row.querySelector(".cname").value=c.n||"";
  row.querySelector(".crole").value=c.r||"";
  row.querySelector(".cphone").value=c.phone||PHONES[c.n]||"";
  if(c.nophone) row.dataset.nophone="1";
  $("f-contacts").appendChild(row);
}
function openForm(m){
  editingId=m?m.id:null;
  $("add-form").reset();
  $("f-title").textContent=m?`Modifier : ${m.client}`:"Nouveau rendez-vous";
  $("f-submit").textContent=m?"Enregistrer les modifications":"Enregistrer le rendez-vous";
  const sel=m?m.ams:[view];
  $("f-ams").innerHTML=AMS.map(a=>`<label><input type="checkbox" value="${a.id}" ${sel.includes(a.id)?"checked":""}><span class="dot" style="--c:var(--am-${a.id})"></span>${esc(a.name)}</label>`).join("");
  $("f-contacts").innerHTML="";
  (m&&m.contacts.length?m.contacts:[{}]).forEach(c=>contactRow(c));
  if(m){
    $("f-client").value=m.client; $("f-day").value=m.day||""; $("f-start").value=m.start||""; $("f-end").value=m.end||"";
    $("f-status").value=m.status; $("f-window").value=m.window==="Heure à définir"?"":m.window; $("f-note").value=m.note||"";
  }
  $("f-error").hidden=true;
  $("add-panel").hidden=false; $("add-panel").scrollIntoView({block:"start"}); $("f-client").focus({preventScroll:true});
}
function closeForm(){ $("add-panel").hidden=true; }
function formError(msg){ $("f-error").textContent=msg; $("f-error").hidden=false; }

$("add-form").addEventListener("submit", async e=>{
  e.preventDefault();
  if(!db && !local) return formError("L'ajout n'est pas disponible pour l'instant. Rechargez la page.");
  const client=$("f-client").value.trim();
  const ams=[...$("f-ams").querySelectorAll("input:checked")].map(i=>i.value);
  const day=$("f-day").value, start=$("f-start").value, end=$("f-end").value;
  if(!client) return formError("Indiquez le client.");
  if(!ams.length) return formError("Cochez au moins un AM.");
  if(end && !start) return formError("Indiquez l'heure de début.");
  if(start && end && toMin(end)<=toMin(start)) return formError("L'heure de fin doit être après l'heure de début.");
  const contacts=[...$("f-contacts").querySelectorAll(".crow")].map(r=>({
    n:r.querySelector(".cname").value.trim(), r:r.querySelector(".crole").value.trim(), phone:r.querySelector(".cphone").value.trim(),
    nophone: r.dataset.nophone==="1" && !r.querySelector(".cphone").value.trim()
  })).filter(c=>c.n);
  let status=$("f-status").value; if(!day && status==="ok") status="jour";
  const btn=$("f-submit"); btn.disabled=true;
  const payload={client, ams, day:day||null, start:start||"", end:end||"", window:$("f-window").value.trim(),
      status, contacts, note:$("f-note").value.trim()};
  try{
    await saveMeeting(editingId, payload);
    closeForm(); toast(editingId?"Rendez-vous modifié":"Rendez-vous ajouté");
  }catch(err){
    formError(err&&err.code==="permission-denied" ? "Enregistrement refusé : un champ est peut-être trop long (client 120 caractères, note 300)."
      : "L'enregistrement a échoué. Réessayez dans un instant.");
  }finally{ btn.disabled=false; }
});

async function deleteMeeting(id){
  try{
    if(local){ localSave(localLoad().filter(x=>x.id!==id)); localRefresh(); }
    else await deleteDoc(doc(db,"rdv",id));
    toast("Rendez-vous supprimé");
  }
  catch(err){ toast("Suppression impossible"); }
}

function startSync(){
  if(unsub) return;
  dbState="loading"; render();
  const timer=setTimeout(()=>{ if(dbState==="loading"){ dbState="slow"; render(); } },10000);
  unsub=onSnapshot(collection(db,"rdv"), snap=>{
    if(!snap.metadata.fromCache) clearTimeout(timer);
    dbState="ready";
    ADDED=snap.docs.map(normalize).filter(Boolean);
    render();
  }, ()=>{ clearTimeout(timer); dbState="off"; render(); });
}
function stopSync(){ if(unsub){ unsub(); unsub=null; } ADDED=[]; dbState="loading"; }

function render(){ computeConflicts(); renderFilters(); renderKpis(); renderBanner(); renderDays(); renderImport(); }
const teamView = () => !profile || profile==="jc";
function fromHash(){
  const h=location.hash.slice(1);
  view = teamView() ? (VIEWS.includes(h)?h:"tous") : profile;
  $("filters-nav").hidden = !teamView();
  render();
}


/* ---------- Profil (pas de connexion : chacun choisit son prénom) ---------- */
const PROFILE_KEY="tfr-profile";
let profile=null;
try{ const p=localStorage.getItem(PROFILE_KEY); if(p && VIEWS.includes(p)) profile=p; }catch(e){}
function currentEmail(){ return profile && amById[profile] ? amById[profile].name : "Équipe"; }

$("profiles").innerHTML=AMS.map(a=>`<button class="profile-btn" type="button" data-profile="${a.id}" style="--c:var(--am-${a.id})"><span class="dot"></span><span>${esc(a.name)}<small>${esc(a.presence)}</small></span></button>`).join("");

function showHome(){ $("app").hidden=true; $("home").hidden=false; }
function showApp(){
  $("home").hidden=true; $("app").hidden=false;
  $("who").textContent = profile && amById[profile] ? "Profil : "+amById[profile].name : "Vue d'ensemble";
}
function chooseProfile(p){
  profile = p==="tous" ? null : p;
  try{ profile ? localStorage.setItem(PROFILE_KEY, profile) : localStorage.removeItem(PROFILE_KEY); }catch(e){}
  showApp();
  const target = p==="jc" ? "tous" : p;
  if(location.hash==="#"+target) fromHash(); else location.hash=target;
  window.scrollTo(0,0);
}
document.addEventListener("click", e=>{
  const b=e.target.closest("[data-profile]"); if(b){ chooseProfile(b.dataset.profile); return; }
  const g=e.target.closest("[data-group]"); if(g){ groupMode=g.dataset.group; render(); return; }
  if(e.target.closest("#switch-btn")){ closeForm(); try{ localStorage.removeItem(PROFILE_KEY); }catch(_){} profile=null; history.replaceState(null,"",location.pathname); showHome(); }
});

/* ---------- Base de données ---------- */
const configured = firebaseConfig && !String(firebaseConfig.apiKey||"").startsWith("REMPLACER");
if(configured){
  import(FB+"firebase-app.js").then(async ({initializeApp})=>{
    const fs = await import(FB+"firebase-firestore.js");
    ({collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, writeBatch} = fs);
    db = fs.getFirestore(initializeApp(firebaseConfig));
    startSync();
  }).catch(()=>{ dbState="off"; render(); });
} else {
  local=true;
  $("home-error").textContent="Mode test : Firebase n'est pas encore branché, les rendez-vous restent sur cet appareil.";
  $("home-error").hidden=false;
  localRefresh();
}

if(location.hash.slice(1) && VIEWS.includes(location.hash.slice(1))) showApp();
else if(profile){ showApp(); history.replaceState(null,"","#"+(profile==="jc"?"tous":profile)); }
else showHome();

/* ---------- Import initial (fichier JSON fourni à part, jamais commité) ---------- */
$("import-file").addEventListener("change", async e=>{
  const file=e.target.files && e.target.files[0]; if(!file) return;
  try{
    const data=JSON.parse(await file.text());
    const items=Array.isArray(data)?data:Object.entries(data).map(([id,v])=>({id,...v}));
    if(local){
      const L=localLoad(), now=new Date().toISOString(); let n=0;
      for(const it of items.slice(0,400)){ if(!it||typeof it!=="object") continue;
        const id=typeof it.id==="string"&&it.id?it.id:"l"+Date.now().toString(36)+n;
        const i=L.findIndex(x=>x.id===id); const row={...it, id, createdBy:currentEmail(), createdAt:now};
        if(i>=0) L[i]=row; else L.push(row); n++; }
      localSave(L); localRefresh(); toast(n+" rendez-vous importés"); e.target.value=""; return;
    }
    const batch=writeBatch(db); let n=0;
    for(const it of items.slice(0,400)){
      if(!it || typeof it!=="object") continue;
      const {id, ...body}=it;
      const ref = (typeof id==="string" && /^[A-Za-z0-9_-]{1,60}$/.test(id)) ? doc(db,"rdv",id) : doc(collection(db,"rdv"));
      batch.set(ref, {...body, createdBy:currentEmail(), createdAt:new Date().toISOString()}); n++;
    }
    await batch.commit(); toast(n+" rendez-vous importés");
  }catch(err){ toast("Import impossible : fichier invalide ou refusé"); }
  e.target.value="";
});

document.addEventListener("click",e=>{
  const f=e.target.closest(".chip-btn"); if(f){ location.hash = f.dataset.v==="tous" ? "tous" : f.dataset.v; return; }
  const c=e.target.closest(".copy"); if(c){ copy(c.dataset.copy,c); return; }
  const del=e.target.closest(".del");
  if(del){
    if(del.dataset.armed){ deleteMeeting(del.dataset.del); }
    else { del.dataset.armed="1"; del.textContent="Confirmer la suppression"; setTimeout(()=>{ if(del.isConnected){ delete del.dataset.armed; del.textContent="Supprimer"; } },4000); }
    return;
  }
  const ed=e.target.closest(".edit");
  if(ed){ const m=allMeetings().find(x=>x.id===ed.dataset.edit); if(m) openForm(m); return; }
  const x=e.target.closest(".crow .x"); if(x){ x.parentElement.remove(); if(!$("f-contacts").children.length) contactRow(); return; }
  if(e.target.id==="add-open"){ openForm(); return; }
  if(e.target.id==="add-cancel"){ closeForm(); return; }
  if(e.target.id==="f-add-contact"){ contactRow(); return; }
  if(e.target.id==="ask") copy(askText(), e.target);
});
window.addEventListener("hashchange",()=>{ if(VIEWS.includes(location.hash.slice(1)) && $("app").hidden) showApp(); fromHash(); });
renderWatch(); if(!$("app").hidden) fromHash();

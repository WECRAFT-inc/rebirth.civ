/* Rebirth Project · portail des passagers d'Alterra
   Comptes, candidatures et contenu : Worker ReLink (le même que l'Emeraldian Express et ReLaunch). */
const CONFIG = {
  api: "https://relink-auth.refugeemeraudien-direction.workers.dev",
  discordClientId: "1333801116692910172",
  formType: "rebirth",
  scope: "rebirth",
  editPerm: "rebirth.edit",
  liveHosts: /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/,   // ailleurs (aperçu Claude), le site passe en mode aperçu
};

/* ================================================================ outils */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const safeUrl = u => /^https:\/\//i.test(String(u || "")) ? String(u) : "";
const sleep = ms => new Promise(r => setTimeout(r, ms));
function toast(msg, err) { const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg; $("#toasts").append(t); setTimeout(() => t.remove(), 4200); }
const fmtDate = (iso, time = true) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return ""; const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); return time && String(iso).length > 10 ? s + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : s; };
const shortDate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }); };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const plain = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "<");

const PREVIEW = new URLSearchParams(location.search).has("apercu") || !CONFIG.liveHosts.test(location.hostname);
if (PREVIEW) $("#apercu").hidden = false;

/* ================================================================ données fixes */
const CATS = [
  { id: "Équipage", n: 81, img: "officier", t: [["officier", "Officier d'équipage"], ["equipage", "Équipage"], ["pilote", "Pilote"], ["ingenieur", "Ingénieur"], ["technicien", "Technicien"], ["communications", "Communications"], ["securite", "Sécurité"], ["medecin_bord", "Médecin de bord"], ["scientifique", "Scientifique"], ["explorateur", "Explorateur"]],
    d: "Personnel de bord d'Alterra et de la marine fédérale. Passerelle, ingénierie, sécurité, sciences.", jobs: "Capitaine, pilote, ingénieur énergie, technicien coque et EVA, agent de sécurité, officier comms" },
  { id: "Armée", n: 45, img: "armee", t: [["armee", "Armée"], ["armee_officier", "Officier de l'armée"]],
    d: "Le 2e bataillon fédéral, sous commandement de l'Union. Garde, intervention, éclaireurs de surface.", jobs: "Garde de l'armurerie, éclaireur de surface, section d'intervention, démineur" },
  { id: "Travailleurs", n: 60, img: "mineur", t: [["mineur", "Mineur"], ["raffineur", "Raffineur"], ["constructeur", "Constructeur d'avant-poste"], ["agronome", "Agronome"], ["cuisinier", "Cuisine"], ["medecin", "Médecin"], ["infirmier", "Infirmier"], ["pompier", "Pompier-secouriste"], ["entretien", "Entretien"]],
    d: "Contrat T : votre passage est financé par votre travail, à bord puis sur la colonie.", jobs: "Mineur, raffineur, fermier hydroponique, cuisinier, infirmier, pompier-secouriste" },
  { id: "Colons", n: 114, img: "colon", t: [["colon", "Colon"]],
    d: "Les quotas des onze nations du Conseil. Ceux qui bâtiront la colonie.", jobs: "Enseignant, journaliste de bord, commerçant, bricoleur, urbaniste, artiste" },
];
const PLACES = [
  ["La passerelle", "À l'avant de la tour, sur deux niveaux. On y décide des sauts."], ["Le Mess", "Sous le grand dôme vitré de la proue."],
  ["Le métro central", "Il parcourt l'axe du vaisseau, avec une station dans chaque moyeu."], ["L'atrium jardin", "Une salle ronde plantée, sur plusieurs ponts, sous une verrière."],
  ["Anneau Alpha", "Accueil et quartiers des colons."], ["Anneau Bêta", "Agriculture et production."], ["Anneau Gamma", "Habitat, école, recherche."],
  ["Le hangar", "Sous la proue, ouvert sur le vide par de grandes trappes."], ["Les baies à drones", "Dans les ailerons, desservies par des ascenseurs."],
];
const DEF = {
  texts: { statut: "bientot", depart: "", horaires: "", discord: "", modpack: "", serveur: "", minuit: "on", minuitMsg: "Ils vous vendent une nouvelle Terre.\nLisez ce qu'ils n'écrivent pas en gros.\n\n— M." },
  rules: [],
  faq: [
    { q: "Comment obtenir une place ?", a: "Déposez une demande d'embarquement sur ce portail. Le service des embarquements l'examine et vous répond.\n\nHRP : connexion avec Discord, réponse de l'organisation sur Discord." },
    { q: "Faut-il connaître l'histoire avant de partir ?", a: "Non. Tout ce qu'un passager doit savoir lui sera communiqué à bord.\n\nHRP : l'univers se découvre en jeu, par les rapports, les transmissions et les autres joueurs." },
    { q: "Puis-je choisir ma catégorie ?", a: "Vous indiquez vos préférences. Alterra procède à l'affectation selon les besoins de la mission.\n\nHRP : l'organisation attribue les rôles pour équilibrer l'équipage." },
    { q: "Combien de temps dure le voyage ?", a: "Neuf sauts jusqu'à Alpha du Centaure.\n\nHRP : 9 sessions de 3 h 30, une par saut, en deux quarts (jour et nuit)." },
    { q: "Qu'est-ce que l'empreinte Minecraft ?", a: "HRP : la liaison de votre compte Minecraft à votre dossier. Votre poste et vos accès vous suivent alors sur le serveur." },
    { q: "Quelle version du jeu ?", a: "HRP : Minecraft Java 1.21.1 avec NeoForge et le modpack Rebirth, dont le lien est donné aux joueurs retenus." },
  ],
  news: [], sessions: [], dev: [],
};
let CT = structuredClone(DEF);

/* ================================================================ API ReLink */
const TK = "rb_token";
const token = () => store.get(TK, "");
async function api(path, o = {}) {
  if (PREVIEW) return previewApi(path, o);
  const t = o.auth === false ? "" : token(), h = { Accept: "application/json" };
  let body; if (o.body !== undefined) { h["Content-Type"] = "application/json"; body = JSON.stringify(o.body); }
  if (t) h.Authorization = "Bearer " + t;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
  let r;
  try { r = await fetch(CONFIG.api + path, { method: o.method || "GET", headers: h, body, signal: ctl.signal, cache: "no-store" }); }
  catch { clearTimeout(tm); const e = new Error("Liaison avec Alterra impossible. Réessayez dans un instant."); e.net = true; throw e; }
  clearTimeout(tm);
  const txt = await r.text(); let d = null; try { d = txt ? JSON.parse(txt) : null; } catch {}
  if (!r.ok) {
    const er = d && d.error, e = new Error((er && er.message) || (typeof er === "string" ? er : "") || "Erreur " + r.status);
    e.status = r.status; e.code = er && er.code;
    if (r.status === 401 && t && !o.keep) { store.set(TK, null); ME = null; renderAuth(); }
    throw e;
  }
  return d;
}
function previewApi(path, o) {
  const P = store.get("rb_apercu", { content: {}, submitted: false, mc: null }), save = () => store.set("rb_apercu", P), m = o.method || "GET";
  if (path === "/me") return Promise.resolve({ id: "apercu", pseudo: "Passager d'essai", avatar_url: "", minecraft_username: P.mc });
  if (path.startsWith("/me/permissions")) return Promise.resolve({ permissions: [CONFIG.editPerm] });
  if (path === "/me/sessions") return Promise.resolve({ current_session_id: "a", sessions: [{ id: "a", created_at: new Date().toISOString(), user_agent: navigator.userAgent }] });
  if (path === "/site/content") return Promise.resolve({ data: P.content });
  if (path.startsWith("/admin/site/content/")) { P.content[path.split("/").pop()] = o.body; save(); return Promise.resolve({ ok: true }); }
  if (path.startsWith("/submission/")) return Promise.resolve(m === "POST" ? { ok: true } : { submitted: P.submitted });
  if (path.startsWith("/forms/")) { P.submitted = true; save(); return Promise.resolve({ ok: true }); }
  if (path === "/link/confirm") { P.mc = "Joueur_" + o.body.code.slice(0, 3); save(); return Promise.resolve({ minecraft_username: P.mc }); }
  return Promise.resolve({});
}

/* ================================================================ identification */
let ME = null, ADMIN = false, SUB = null, SESS = null;
const REDIRECT = () => location.origin + location.pathname;
function login(ret) {
  if (PREVIEW) { store.set(TK, "apercu"); refreshMe(); return; }
  const s = crypto.randomUUID(); ss.set("rb_state", s); ss.set("rb_ret", ret || "dossier");
  location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: CONFIG.discordClientId, response_type: "code", redirect_uri: REDIRECT(), scope: "identify email", state: s });
}
async function oauthCallback() {
  const q = new URLSearchParams(location.search), code = q.get("code");
  if (!code && !q.get("error")) return;
  const ok = q.get("state") && q.get("state") === ss.get("rb_state"); ss.set("rb_state", null);
  const ret = ss.get("rb_ret") || "dossier"; ss.set("rb_ret", null);
  history.replaceState(null, "", location.pathname + "#" + ret);
  if (!code || !ok) { toast("Identification annulée.", true); return; }
  try { const d = await api("/auth/discord", { method: "POST", body: { code, redirect_uri: REDIRECT() }, auth: false }); store.set(TK, d.access_token); toast("Identité confirmée. Bienvenue, " + (d.pseudo || "passager") + "."); }
  catch (e) { toast(e.message, true); }
}
async function loadMe() {
  ME = null; ADMIN = false; SUB = null;
  if (!token()) return;
  try { ME = await api("/me"); } catch { ME = null; return; }
  try { const p = await api("/me/permissions?scope=" + CONFIG.scope, { keep: true }); const L = p.permissions || []; ADMIN = L.includes(CONFIG.editPerm) || L.includes("admin.access"); } catch {}
  try { SUB = await api("/submission/" + CONFIG.formType, { keep: true }); } catch (e) { SUB = { error: e.message }; }
}
async function refreshMe() { await loadMe(); renderAuth(); if (current) enter(current); }
document.addEventListener("click", e => { const b = e.target.closest("[data-login]"); if (b) login(b.dataset.login); });
const dossierNo = () => "E-M-03/P-" + String(hash(ME ? (ME.discord_id || ME.id || ME.pseudo) : "x") % 9000 + 1000);
function setAv(el, u) { el.style.backgroundImage = u && safeUrl(u.avatar_url) ? `url("${u.avatar_url}")` : ""; }
function renderAuth() {
  const c = $("#passChip"); c.classList.toggle("in", !!ME);
  setAv($("#passAv"), ME); $("#passTx").textContent = ME ? (ME.pseudo || "Mon dossier") : "Identification";
  const sent = SUB && SUB.submitted;
  $$("[data-cta]").forEach(b => { b.textContent = sent ? "Suivre mon dossier" : "Déposer une demande d'embarquement"; b.href = sent ? "#dossier" : "#embarquement"; });
  buildRoute();
}

/* ================================================================ contenu */
async function loadContent() {
  if (!PREVIEW) { const c = store.get("rb_content_cache", null); if (c) applyContent(c); }
  try { const r = await api("/site/content", { auth: false }); const d = (r && r.data) || {}; if (!PREVIEW) store.set("rb_content_cache", d); applyContent(d); } catch {}
}
function applyContent(d) {
  CT = structuredClone(DEF);
  for (const k of Object.keys(DEF)) if (d && d[k] != null) CT[k] = k === "texts" ? Object.assign({}, DEF.texts, d[k]) : d[k];
  if (!Array.isArray(CT.faq) || !CT.faq.length) CT.faq = DEF.faq;
  renderAll();
}

/* ================================================================ la trajectoire (navigation) */
const STATIONS = [["programme", "01", "Le programme"], ["meridian", "02", "Le Meridian III"], ["traversee", "03", "La traversée"], ["embarquement", "04", "Embarquement"], ["conditions", "05", "Conditions"], ["service", "06", "Service passagers"], ["dossier", "07", "Dossier passager"]];
const VIEWS = ["programme", "meridian", "traversee", "embarquement", "conditions", "service", "dossier", "intranet", "mentions"];
let current = null, shipLen = 0, shipAnim = 0, stationLen = {};
function buildRoute() {
  const list = STATIONS.concat(ADMIN ? [["intranet", "HRP", "Intranet"]] : []);
  const W = Math.max(innerWidth, list.length * 132), H = $("#route").clientHeight || 92;
  $("#routeIn").style.width = W + "px";
  const svg = $("#routeSvg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const y0 = H * 0.36, path = $("#routePath");
  path.setAttribute("d", `M -20 ${y0 + 16} C ${W * 0.28} ${y0 - 16}, ${W * 0.62} ${y0 + 22}, ${W + 20} ${y0 - 12}`);
  const L = path.getTotalLength(), pad = Math.min(110, W * 0.08);
  stationLen = {};
  $("#stations").innerHTML = list.map(([id, n, label], i) => {
    const l = pad + (L - pad * 2) * (i / (list.length - 1)), p = path.getPointAtLength(l); stationLen[id] = l;
    return `<a class="st${id === "intranet" ? " adm" : ""}${id === current ? " on" : ""}" href="#${id}" style="left:${p.x}px;top:${p.y}px;transform:translate(-50%,-10px)"><i></i><span>${label}</span></a>`;
  }).join("");
  if (current && stationLen[current] != null) placeShip(stationLen[current]);
}
function placeShip(l) {
  const path = $("#routePath"), p = path.getPointAtLength(l), q = path.getPointAtLength(Math.min(path.getTotalLength(), l + 2));
  const a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
  $("#routeShip").style.transform = `translate(${p.x}px,${p.y - 20}px) rotate(${a}deg)`; shipLen = l;
}
function flyShip(id) {
  const to = stationLen[id]; if (to == null) return;
  cancelAnimationFrame(shipAnim);
  const from = shipLen, t0 = performance.now(), dur = RM ? 0 : 900;
  const r = $("#route"), st = $(`.st[href="#${id}"]`);
  if (st && r.scrollWidth > r.clientWidth) r.scrollTo({ left: st.offsetLeft - r.clientWidth / 2, behavior: RM ? "auto" : "smooth" });
  const step = now => { const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; placeShip(from + (to - from) * e); if (k < 1) shipAnim = requestAnimationFrame(step); };
  shipAnim = requestAnimationFrame(step);
}
addEventListener("resize", () => { buildRoute(); });

function route() {
  let v = location.hash.slice(1) || "programme";
  if (!VIEWS.includes(v)) v = "programme";
  if (v === current) return;
  const swap = () => {
    $$(".view").forEach(s => s.hidden = s.id !== "v-" + v);
    current = v;
    document.title = (v === "programme" ? "Alterra · Programme Meridian III" : $("#v-" + v).dataset.title + " · Alterra");
    $$(".st").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
    scrollTo({ top: 0, behavior: "instant" }); onScroll(); closeHrp();
    enter(v);
  };
  flyShip(v);
  if (document.startViewTransition && !RM && current) document.startViewTransition(swap); else swap();
}
function onScroll() { $("#bar").classList.toggle("solid", scrollY > 30 || current !== "programme"); }
addEventListener("scroll", onScroll, { passive: true });
addEventListener("hashchange", route);
function enter(v) {
  if (v === "programme") initHero();
  if (v === "meridian") initViewer();
  if (v === "embarquement") renderApply();
  if (v === "dossier") renderDossier();
  if (v === "intranet") renderAdmin();
  if (v === "service") initChat();
  if (v === "conditions") renderSign();
}

/* ================================================================ écran d'accès */
let gateOpen = false;
async function runGate(force, ready) {
  if (!force && (store.get("rb_gate", false) || RM)) return;
  if (ready) await Promise.race([ready, sleep(1200)]);
  const g = $("#gate"), log = $("#gateLog"); g.hidden = false; g.classList.remove("out"); log.innerHTML = ""; $("#gateGo").hidden = true;
  document.body.style.overflow = "hidden";
  const j = launchLabel();
  const lines = [
    ["Connexion au réseau Alterra", "établie"], ["Origine de la connexion", "Terre"], ["Programme", "Meridian III · mission E-M-03"],
    ["Fenêtre de lancement", j.long], ["Demandes d'embarquement", (STATUTS[CT.texts.statut] || STATUTS.bientot)[0].toLowerCase()],
  ];
  let stop = false; gateOpen = true; const end = () => { if (stop) return; stop = true; gateOpen = false; store.set("rb_gate", true); g.classList.add("out"); document.body.style.overflow = ""; setTimeout(() => g.hidden = true, 600); armMinuit(); if (current === "programme") initHero(); };
  $("#gateGo").onclick = end;
  const onKey = e => { if (e.key === "Escape" || e.key === "Enter") { removeEventListener("keydown", onKey); end(); } }; addEventListener("keydown", onKey);
  for (const [k, v] of lines) {
    if (stop) return;
    const row = document.createElement("div"); row.className = "gl";
    const base = "> " + k + " "; row.textContent = base + ".".repeat(Math.max(2, 34 - base.length)) + " ";
    const b = document.createElement("b"); b.textContent = v; row.append(b); log.append(row);
    await sleep(430);
  }
  $("#gateGo").hidden = false; $("#gateGo").focus();
}
$("#replayGate").addEventListener("click", () => { closeHrp(); runGate(true); });

/* ================================================================ compte à rebours */
const STATUTS = { bientot: ["Bientôt ouvertes", ""], ouvertes: ["Ouvertes", "open"], fermees: ["Fermées", "closed"], complet: ["Complet", "closed"] };
function sessArr() { const S = Array.isArray(CT.sessions) ? CT.sessions : []; return Array.from({ length: 9 }, (_, i) => Object.assign({ n: i + 1, date: "", status: "plan", title: "" }, S.find(s => s.n === i + 1) || {})); }
const nextSession = () => sessArr().find(s => s.status !== "done");
function launchTarget() {
  let iso = CT.texts.depart; const nx = nextSession();
  if (iso && new Date(iso) < new Date() && nx && nx.date) iso = nx.date;
  if (!iso && nx && nx.date) iso = nx.date;
  const t = iso ? new Date(iso) : null; return t && !isNaN(t) ? t : null;
}
function launchLabel() {
  const t = launchTarget(); if (!t) return { short: "à annoncer", long: "date à annoncer" };
  const ms = t - Date.now(); if (ms <= 0) return { short: "en cours", long: "en cours" };
  const d = Math.ceil(ms / 864e5); return { short: "J-" + d, long: "J-" + d + " · " + shortDate(t.toISOString()) };
}
let flipTimer = null, flipPrev = "";
function renderFlip() {
  clearInterval(flipTimer);
  const t = launchTarget(), box = $("#flip");
  $("#launchTx").textContent = launchLabel().short;
  if (!t) { box.innerHTML = ["Jours", "Heures", "Min", "Sec"].map((l, i) => unit(i ? "--" : "---", l)).join(sep()); $("#flipSub").textContent = "Date communiquée prochainement"; flipPrev = ""; return; }
  $("#flipSub").textContent = fmtDate(t.toISOString());
  const tick = () => {
    let ms = Math.max(0, t - Date.now());
    const d = Math.floor(ms / 864e5); ms %= 864e5; const h = Math.floor(ms / 36e5); ms %= 36e5; const m = Math.floor(ms / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    const vals = [String(d).padStart(3, "0"), String(h).padStart(2, "0"), String(m).padStart(2, "0"), String(s).padStart(2, "0")];
    const key = vals.join("|");
    if (!flipPrev) { box.innerHTML = vals.map((v, i) => unit(v, ["Jours", "Heures", "Min", "Sec"][i])).join(sep()); }
    else {
      const ds = $$(".d", box), all = vals.join("");
      [...all].forEach((ch, i) => { const el = ds[i]; if (el && el.textContent !== ch) { el.classList.remove("f"); void el.offsetWidth; el.classList.add("f"); setTimeout(() => el.textContent = ch, 200); } });
    }
    flipPrev = key; $("#launchTx").textContent = launchLabel().short;
  };
  tick(); flipTimer = setInterval(tick, 1000);
}
const unit = (v, l) => `<div class="u"><div class="ds">${[...v].map(c => `<span class="d">${c}</span>`).join("")}</div><small>${l}</small></div>`;
const sep = () => '<span class="sep">:</span>';

/* ================================================================ le programme */
let heroDone = false;
async function initHero() {
  if (heroDone || gateOpen) return; heroDone = true;
  try { const { createViewer } = await import("./viewer3d.js"); await createViewer($("#heroShip"), { reduced: RM, view: "trois", fov: 22, baseYaw: -0.35, scrollEl: $("#hero") }); }
  catch (e) { console.warn("3D indisponible :", e); }
}
$$(".screen-tabs button").forEach(b => b.addEventListener("click", () => {
  $$(".screen-tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  const img = $("#shot"); img.style.opacity = 0;
  const alt = { alertes: "Console de bord Meridian : alertes critiques en cours", carte: "Console de bord Meridian : carte interstellaire", manuel: "Console de bord Meridian : manuel de bord" }[b.dataset.shot];
  setTimeout(() => { img.src = "assets/console/" + b.dataset.shot + ".webp"; img.alt = alt; img.onload = () => img.style.opacity = 1; }, 180);
}));
$("#cats").innerHTML = CATS.map((c, ci) => `<article class="cat">
  <span class="cat-n">Catégorie ${String(ci + 1).padStart(2, "0")}</span>
  <div class="cat-fig"><img src="assets/tenues/${c.img}.webp" alt="Tenue ${esc(c.t[0][1])}" width="130" height="200" loading="lazy"></div>
  <h3>${c.id}</h3><span class="cat-c">${c.n} places</span>
  <p>${c.d}</p>
  <div class="cat-role">${esc(c.t[0][1])}</div>
  ${c.t.length > 1 ? `<div class="cat-th" role="group" aria-label="Tenues ${c.id}">${c.t.map((t, i) => `<button type="button" aria-pressed="${i === 0}" data-t="${t[0]}" data-l="${esc(t[1])}" title="${esc(t[1])}"><img src="assets/tenues/${t[0]}.webp" alt="${esc(t[1])}" width="25" height="38" loading="lazy"></button>`).join("")}</div>` : ""}
</article>`).join("");
$("#cats").addEventListener("click", e => {
  const b = e.target.closest(".cat-th button"); if (!b) return;
  const card = b.closest(".cat"), img = $(".cat-fig img", card);
  $$(".cat-th button", card).forEach(x => x.setAttribute("aria-pressed", x === b)); $(".cat-role", card).textContent = b.dataset.l;
  img.classList.add("swap"); setTimeout(() => { img.src = "assets/tenues/" + b.dataset.t + ".webp"; img.alt = "Tenue " + b.dataset.l; img.classList.remove("swap"); }, 200);
});
function renderNews() {
  const L = (CT.news || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  $("#newsSect").hidden = !L.length;
  const row = (n, adm) => `<article><time>Communiqué<small>${esc(shortDate(new Date(n.at).toISOString()).replace(/\d{4}$/, "2851"))}</small></time><div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>${adm ? `<button class="mini" type="button" data-delnews="${esc(n.id)}">Retirer</button>` : ""}</div></article>`;
  $("#news").innerHTML = L.slice(0, 4).map(n => row(n)).join("");
  $("#newsAdm").innerHTML = L.map(n => row(n, 1)).join("") || '<p class="hint">Aucun communiqué publié.</p>';
}
/* le saut : images réelles du saut hyperespace du mod */
const FRAMES = 50, frames = []; let jumpReady = false, lastF = -1;
const jumpCv = $("#jumpCv"), jcx = jumpCv.getContext("2d");
function drawJump() {
  const box = $("#jump"); if (current !== "programme") return;
  const r = box.getBoundingClientRect(), total = r.height - innerHeight;
  if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return;
  if (!jumpReady) { jumpReady = true; for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = "async"; im.src = `assets/saut/${String(i).padStart(2, "0")}.webp`; frames.push(im); } }
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total))), f = Math.min(FRAMES - 1, Math.floor(p * FRAMES));
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(jumpCv.clientWidth * dpr), H = Math.round(jumpCv.clientHeight * dpr);
  if (jumpCv.width !== W || jumpCv.height !== H) { jumpCv.width = W; jumpCv.height = H; lastF = -1; }
  if (f !== lastF) { const im = frames[f]; if (im && im.complete && im.naturalWidth) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; jcx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); lastF = f; } else if (im) im.onload = () => { lastF = -1; drawJump(); }; }
  const step = p < .38 ? 0 : p < .72 ? 1 : 2;
  $$(".jump-txt p").forEach(x => x.classList.toggle("on", +x.dataset.step === step));
  $$(".jump-bar li").forEach((li, i) => li.classList.toggle("on", i < Math.ceil(p * 9)));
}
addEventListener("scroll", () => requestAnimationFrame(drawJump), { passive: true });
addEventListener("resize", () => { lastF = -1; drawJump(); });

/* ================================================================ le Meridian III */
let viewer = null, viewerStarted = false;
async function initViewer() {
  if (viewerStarted) return; viewerStarted = true;
  try {
    const { createViewer } = await import("./viewer3d.js");
    viewer = await createViewer($("#viewer3d"), { interactive: true, hd: innerWidth > 900, reduced: RM, view: "profil", fov: 28 });
    $("#viewerLoad").remove(); $("#modelLbl").textContent = viewer.label;
    const m = viewer.label.match(/([\d\s ]+) m$/); if (m) $("#specLen").textContent = m[1].trim() + " m";
    $("#spinBtn").setAttribute("aria-pressed", String(!RM));
  } catch (e) { $("#viewerLoad").textContent = "La vue 3D n'est pas disponible sur cet appareil."; console.warn(e); }
}
$$(".viewer-tools [data-cam]").forEach(b => b.addEventListener("click", () => { $$(".viewer-tools [data-cam]").forEach(x => x.classList.toggle("on", x === b)); viewer && viewer.setView(b.dataset.cam); }));
$("#spinBtn").addEventListener("click", e => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); viewer && viewer.setSpin(on); });
$("#fsBtn").addEventListener("click", () => { const v = $(".viewer"); try { document.fullscreenElement ? document.exitFullscreen() : v.requestFullscreen(); } catch {} });
$("#places").innerHTML = PLACES.map(([t, d]) => `<div><b>${t}</b><span>${d}</span></div>`).join("");

/* ================================================================ la traversée + infos HRP */
function renderVoyage() {
  const S = sessArr(), nx = nextSession(), T = CT.texts;
  const pre = [["Dépôt de la demande", "Sur ce portail, auprès du service des embarquements.", ""], ["Examen et affectation", "Votre catégorie et votre poste vous sont attribués.", ""], ["Purge à la station Selene", "Quarantaine préalable sur la face cachée de la Lune.", ""], ["Embarquement · J-0", "Départ de l'orbite lunaire.", T.depart]];
  $("#voyage").innerHTML = pre.map(([b, p, d], i) => `<li class="pre"><span class="dot">${["D", "A", "P", "J0"][i]}</span><div><b>${b}</b><p>${p}</p></div><span class="when">${d ? esc(shortDate(d)) : ""}</span></li>`).join("")
    + S.map(s => `<li class="${s.status === "done" ? "done" : nx && nx.n === s.n ? "now" : ""}${[3, 5, 7, 9].includes(s.n) ? " relay" : ""}"><span class="dot">${s.n}</span><div><b>Saut ${s.n}</b><p>${s.title ? esc(s.title) + "." : s.status === "done" ? "Saut effectué." : nx && nx.n === s.n ? "Prochain saut." : "En attente."}</p></div><span class="when">${s.date ? esc(shortDate(s.date)) : "à annoncer"}<small>HRP · session ${s.n}</small></span></li>`).join("")
    + `<li class="pre"><span class="dot">α</span><div><b>Alpha du Centaure</b><p>Arrivée et choix du monde à coloniser.</p></div><span class="when"></span></li>`;
}
function factsHTML() {
  const T = CT.texts, mp = safeUrl(T.modpack), dc = safeUrl(T.discord), first = sessArr().find(s => s.date), m = s => `<span class="muted">${s}</span>`;
  return [
    ["Format", "9 sessions de 3 h 30, en deux quarts"], ["Joueurs", "300 places, sur candidature"],
    ["Premier départ", T.depart ? esc(fmtDate(T.depart)) : first ? esc(fmtDate(first.date)) : m("À annoncer")],
    ["Horaires", T.horaires ? esc(T.horaires) : m("À annoncer")], ["Version", "Minecraft Java 1.21.1 · NeoForge"],
    ["Modpack", mp ? `<a href="${esc(mp)}" rel="noopener">Modpack Rebirth</a>` : m("Lien donné aux joueurs retenus")],
    ["Serveur", T.serveur ? esc(T.serveur) : m("Communiqué aux joueurs retenus")],
    ["Discord", dc ? `<a href="${esc(dc)}" rel="noopener">Rejoindre</a>` : m("Lien à venir")],
    ["Candidatures", esc((STATUTS[T.statut] || STATUTS.bientot)[0])],
  ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}
function renderHrp() {
  $("#facts").innerHTML = factsHTML(); $("#hrpFacts").innerHTML = factsHTML();
  const dc = safeUrl(CT.texts.discord), b = $("#hrpDiscord"); b.hidden = !dc; if (dc) b.href = dc;
}
function openHrp() { $("#hrp").hidden = false; $("#hrpBtn").setAttribute("aria-expanded", "true"); $("#hrpClose").focus(); }
function closeHrp() { $("#hrp").hidden = true; $("#hrpBtn").setAttribute("aria-expanded", "false"); }
$("#hrpBtn").addEventListener("click", () => $("#hrp").hidden ? openHrp() : closeHrp());
$("#hrpClose").addEventListener("click", closeHrp);
$("#hrp").addEventListener("click", e => { if (e.target.id === "hrp") closeHrp(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#hrp").hidden) closeHrp(); });

/* ================================================================ conditions de passage */
function renderRules() {
  const R = Array.isArray(CT.rules) ? CT.rules.filter(r => r && (r.t || r.d)) : [];
  $("#rules").innerHTML = R.length ? R.map(r => `<li><b>${esc(r.t)}</b><span>${esc(r.d)}</span></li>`).join("") : '<li class="empty">Les conditions générales de passage seront publiées avant l\'ouverture des demandes d\'embarquement.</li>';
}
function renderSign() {
  const s = store.get("rb_signed", null);
  $("#signBtn").hidden = !!s; $("#signed").hidden = !s;
  if (s) $("#signed").textContent = s.name + " · " + shortDate(s.at);
}
$("#signBtn").addEventListener("click", () => {
  const name = (store.get("rb_draft", {}) || {})["Nom du personnage"] || (ME && ME.pseudo) || "Passager";
  store.set("rb_signed", { name, at: new Date().toISOString() }); renderSign(); toast("Conditions paraphées.");
});

/* ================================================================ service passagers */
let chatInit = false;
function addMsg(txt, out, typing) { const m = document.createElement("div"); m.className = "msg " + (out ? "out" : "in") + (typing ? " typing" : ""); if (typing) m.innerHTML = "<i></i><i></i><i></i>"; else m.textContent = txt; $("#chatLog").append(m); $("#chatLog").scrollTop = $("#chatLog").scrollHeight; return m; }
async function agentSays(txt) { const t = addMsg("", false, true); await sleep(RM ? 0 : 650 + Math.min(900, txt.length * 6)); t.remove(); addMsg(txt); }
function renderChatQ() { $("#chatQ").innerHTML = CT.faq.map((f, i) => `<button type="button" data-q="${i}">${esc(f.q)}</button>`).join(""); }
function initChat() { if (chatInit) return; chatInit = true; agentSays("Bonjour, ici le service passagers d'Alterra. Comment puis-je vous aider ?"); }
$("#chatQ").addEventListener("click", async e => {
  const b = e.target.closest("[data-q]"); if (!b || b.disabled) return; const f = CT.faq[+b.dataset.q]; if (!f) return;
  b.classList.add("used"); $$("#chatQ button").forEach(x => x.disabled = true);
  addMsg(f.q, true); await agentSays(f.a); $$("#chatQ button").forEach(x => x.disabled = false);
});

/* ================================================================ demande d'embarquement */
const QUIZ = [
  ["Une alarme retentit. Vous…", ["rejoignez votre poste et suivez la procédure", "sécurisez la zone et protégez les civils", "allez réparer, les mains dans le moteur", "rassemblez les vôtres et organisez l'entraide"]],
  ["Dans votre bagage, l'objet essentiel :", ["un manuel technique", "votre arme de service", "une caisse d'outils", "des graines et des photos"]],
  ["La colonie idéale :", ["un vaisseau bien tenu jusqu'au bout", "l'ordre, d'abord", "un travail payé à sa juste valeur", "une société à inventer"]],
  ["Votre quart de nuit :", ["à la passerelle", "en ronde dans les coursives", "à la mine ou aux serres", "au Mess, à refaire le monde"]],
  ["Un supérieur donne un ordre absurde :", ["j'obéis, puis je fais remonter", "j'obéis", "je négocie", "je refuse poliment"]],
];
const STEPS = [
  { id: "id", t: "Identité", h: "Identité du passager", p: "Le personnage que vous incarnerez à bord.", f: [
    { k: "Nom du personnage", req: 1, max: 60 }, { k: "Âge du personnage", req: 1, max: 3, half: 1 }, { k: "Nation d'origine", req: 1, max: 60, half: 1, ph: "ex. Union Fédérale Européenne" },
    { k: "Profession sur Terre", max: 80, ph: "ex. infirmière à Lyon, mineur de glace…" }] },
  { id: "aff", t: "Affectation", h: "Affectation souhaitée", p: "Passez le test d'affectation si vous hésitez, puis choisissez votre catégorie.", quiz: 1, f: [
    { k: "Catégorie souhaitée", req: 1, type: "cat" }, { k: "Poste souhaité", max: 80, ph: "ex. technicien coque et EVA, enseignant, pilote de navette" }] },
  { id: "san", t: "Santé", h: "Questionnaire sanitaire", p: "Obligatoire pour tout passager. Les réponses restent confidentielles.", f: [
    { k: "Exposition au Rethium déclarée", req: 1, type: "sel", o: ["Aucune connue", "Zone verte", "Zone jaune", "Zone rouge"] },
    { k: "Antécédents à déclarer", max: 300, ph: "Facultatif" }, { k: "Purge préalable", req: 1, type: "chk", l: "J'accepte la purge préalable à la station Selene." }] },
  { id: "mot", t: "Motivation", h: "Pourquoi partir ?", p: "Ce qui pousse votre personnage à quitter la Terre.", f: [
    { k: "Pourquoi partez-vous ?", req: 1, type: "ta", max: 700 }, { k: "Ce que vous laissez derrière vous", type: "ta", max: 500 }] },
  { id: "hrp", t: "HRP", hrp: 1, h: "Vous, joueur", p: "Hors roleplay : pour que l'organisation vous contacte et prépare l'événement.", f: [
    { k: "Pseudo Minecraft", req: 1, max: 16, pre: "mc", half: 1 }, { k: "Pseudo Discord", req: 1, max: 40, pre: "dc", half: 1 },
    { k: "Âge (réel)", req: 1, max: 3, half: 1 }, { k: "Sessions auxquelles vous viendrez", req: 1, type: "sel", half: 1, o: ["Les 9", "7 ou 8", "5 ou 6", "Moins de 5"] },
    { k: "Expérience du roleplay", req: 1, type: "sel", half: 1, o: ["Débutant", "Quelques événements", "Confirmé"] }, { k: "Quart préféré", req: 1, type: "sel", half: 1, o: ["Jour", "Nuit", "Peu importe"] },
    { k: "Ce que vous aimeriez vivre pendant l'événement", type: "ta", max: 500 }, { k: "Règlement", req: 1, type: "chk", l: "J'ai lu les conditions de passage (le règlement) et j'accepte que ces réponses soient transmises à l'organisation." }] },
  { id: "sig", t: "Signature", h: "Signature", p: "Relisez, puis signez du nom de votre personnage. La demande est définitive.", sig: 1 },
];
let WZ = store.get("rb_draft", {}) || {}, step = 0, quizA = store.get("rb_quiz", []) || [];
const saveDraft = () => store.set("rb_draft", WZ);
function fieldHTML(f) {
  const v = WZ[f.k] ?? "", a = `data-k="${esc(f.k)}"`;
  if (f.type === "chk") return `<label class="check" ${a}><input type="checkbox"${v ? " checked" : ""}><span>${esc(f.l)}</span></label>`;
  if (f.type === "cat") return `<fieldset class="field${f.req ? " req" : ""}" ${a} style="border:0;padding:0;margin:0"><span>${esc(f.k)}</span><div class="radios">${CATS.map(c => `<label><input type="radio" name="cat" value="${c.id}"${v === c.id ? " checked" : ""}><span><img src="assets/tenues/${c.img}.webp" alt="" width="45" height="70"><b>${c.id}</b>${c.n} places</span></label>`).join("")}</div></fieldset>`;
  let c;
  if (f.type === "sel") c = `<select><option value="">Choisir</option>${f.o.map(o => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (f.type === "ta") c = `<textarea rows="4" maxlength="${f.max}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>${esc(v)}</textarea><span class="cnt">${String(v).length} / ${f.max}</span>`;
  else c = `<input maxlength="${f.max || 100}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>`;
  return `<label class="field${f.req ? " req" : ""}" ${a}><span>${esc(f.k)}</span>${c}</label>`;
}
function quizHTML() {
  const res = quizResult();
  return `<div class="quiz"><b>Test d'affectation Alterra</b>${QUIZ.map(([q, os], i) => `<div class="quiz-q"><span>${i + 1}. ${q}</span><div class="quiz-o">${os.map((o, j) => `<button type="button" data-qz="${i}:${j}" aria-pressed="${quizA[i] === j}">${o}</button>`).join("")}</div></div>`).join("")}${res ? `<div class="quiz-res"><img src="assets/tenues/${res.img}.webp" alt="" width="55" height="84"><div><b>Recommandation Alterra : ${res.id}</b><p class="hint" style="margin:4px 0 8px">${res.d}</p><button class="btn sm" type="button" data-keep="${res.id}">Retenir cette catégorie</button></div></div>` : ""}</div>`;
}
function quizResult() { if (quizA.filter(x => x != null).length < QUIZ.length) return null; const s = [0, 0, 0, 0]; quizA.forEach(j => s[j]++); return CATS[s.indexOf(Math.max(...s))]; }
function renderWizard() {
  const S = STEPS[step];
  $("#wizSteps").innerHTML = STEPS.map((s, i) => `<li class="${i < step ? "done" : i === step ? "on" : ""}${s.hrp ? " is-hrp" : ""}"><i>${i < step ? "✓" : i + 1}</i>${s.t}</li>`).join("");
  let html = `<div><h2>${S.h}</h2><p class="lede">${S.p}</p></div>`;
  if (S.quiz) html += quizHTML();
  if (S.f) { const parts = S.f.map(f => ({ f, h: fieldHTML(f) })); let out = "", buf = []; parts.forEach(({ f, h }) => { if (f.half) { buf.push(h); if (buf.length === 2) { out += `<div class="two">${buf.join("")}</div>`; buf = []; } } else { if (buf.length) { out += buf.join(""); buf = []; } out += h; } }); out += buf.join(""); html += out; }
  if (S.sig) {
    const keys = ["Nom du personnage", "Âge du personnage", "Nation d'origine", "Catégorie souhaitée", "Poste souhaité", "Pseudo Minecraft", "Pseudo Discord"];
    html += `<dl class="recap">${keys.map(k => `<dt>${esc(k)}</dt><dd>${esc(WZ[k] || "—")}</dd>`).join("")}</dl><label class="sigline" data-k="Signature"><span class="hint" style="margin:0">Signature du passager (nom du personnage)</span><input value="${esc(WZ.Signature || "")}" maxlength="60" autocomplete="off"></label>`;
  }
  $("#wizBody").innerHTML = html; $("#wizErr").textContent = "";
  $("#wizPrev").style.visibility = step ? "visible" : "hidden";
  $("#wizNext").textContent = S.sig ? "Signer et déposer la demande" : "Continuer";
  if (S.id === "hrp") $$("[data-k]", $("#wizBody")).forEach(w => { const f = S.f.find(x => x.k === w.dataset.k); const i = $("input", w); if (f && f.pre && i && !i.value) i.value = (f.pre === "mc" ? ME && ME.minecraft_username : ME && ME.pseudo) || ""; if (f && f.k === "Règlement" && store.get("rb_signed", null) && i && !WZ[f.k]) i.checked = true; });
}
function readStep() {
  for (const w of $$("#wizBody [data-k]")) {
    const k = w.dataset.k, cb = $("input[type=checkbox]", w), rd = $("input[type=radio]:checked", w);
    WZ[k] = cb ? (cb.checked ? "Oui" : "") : $("input[type=radio]", w) ? (rd ? rd.value : "") : ($("input,select,textarea", w) || {}).value?.trim() || "";
  }
  saveDraft();
}
function checkStep() {
  const S = STEPS[step];
  for (const f of S.f || []) if (f.req && !WZ[f.k]) { $("#wizErr").textContent = "Champ obligatoire : " + f.k; const w = $(`#wizBody [data-k="${CSS.escape(f.k)}"]`); w && ($("input,select,textarea", w) || w).focus(); return false; }
  if (S.sig && !WZ.Signature) { $("#wizErr").textContent = "Signez la demande du nom de votre personnage."; $("#wizBody .sigline input").focus(); return false; }
  return true;
}
$("#wizBody").addEventListener("input", e => { const t = e.target; if (t.tagName === "TEXTAREA") { const c = t.nextElementSibling; if (c) c.textContent = t.value.length + " / " + t.maxLength; } readStep(); });
$("#wizBody").addEventListener("change", readStep);
$("#wizBody").addEventListener("click", e => {
  const q = e.target.closest("[data-qz]"); if (q) { const [i, j] = q.dataset.qz.split(":").map(Number); quizA[i] = j; store.set("rb_quiz", quizA); readStep(); renderWizard(); return; }
  const k = e.target.closest("[data-keep]"); if (k) { WZ["Catégorie souhaitée"] = k.dataset.keep; WZ["Test d'affectation"] = k.dataset.keep; saveDraft(); renderWizard(); toast("Catégorie retenue : " + k.dataset.keep + "."); }
});
$("#wizPrev").addEventListener("click", () => { readStep(); if (step > 0) { step--; renderWizard(); $("#wiz").scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" }); } });
$("#wizNext").addEventListener("click", async () => {
  readStep(); if (!checkStep()) return;
  if (step < STEPS.length - 1) { step++; renderWizard(); $("#wiz").scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" }); return; }
  const btn = $("#wizNext"); btn.disabled = true; $("#wizErr").textContent = "";
  const body = { "Dossier": dossierNo() }; for (const [k, v] of Object.entries(WZ)) if (v) body[k] = v;
  try {
    await api("/submission/" + CONFIG.formType, { method: "POST", body: {} }).catch(x => { if (x.status !== 409) throw x; });
    await api("/forms/" + CONFIG.formType, { method: "POST", body });
    SUB = { submitted: true }; store.set("rb_cat", WZ["Catégorie souhaitée"] || ""); renderAuth(); renderApply(); scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  } catch (x) {
    btn.disabled = false;
    $("#wizErr").textContent = /webhook/i.test(x.message) ? "Le guichet n'est pas encore branché côté serveur. Prévenez l'organisation." : x.message;
    if (x.status === 409) { SUB = { submitted: true }; renderApply(); }
  }
});
function renderApply() {
  ["#applyOut", "#applyClosed", "#applyDone", "#applyErr", "#wiz"].forEach(s => $(s).hidden = true);
  if (!ME) { $("#applyOut").hidden = false; return; }
  if (SUB && SUB.submitted) { $("#applyDone").hidden = false; $("#doneNo").textContent = dossierNo(); return; }
  const st = CT.texts.statut;
  if (st !== "ouvertes" && !PREVIEW) {
    $("#applyClosed").hidden = false;
    $("#closedT").textContent = st === "bientot" ? "Guichet bientôt ouvert" : st === "complet" ? "Embarquement complet" : "Guichet fermé";
    $("#closedP").textContent = st === "bientot" ? "Les demandes d'embarquement ne sont pas encore ouvertes. Votre identification est enregistrée : revenez ici à l'ouverture." : "Les demandes d'embarquement sont closes pour ce départ.";
    return;
  }
  if (SUB && SUB.error) { const e = $("#applyErr"); e.hidden = false; $("p", e).textContent = SUB.error; return; }
  $("#wiz").hidden = false; renderWizard();
}
$("#applyRetry").addEventListener("click", refreshMe);

/* ================================================================ dossier passager */
async function renderDossier() {
  $("#dosOut").hidden = !!ME; $("#dosIn").hidden = !ME; if (!ME) return;
  const no = dossierNo(), name = (WZ["Nom du personnage"] || ME.pseudo || "Passager");
  $("#idNo").textContent = no; setAv($("#idPhoto"), ME); if (!$("#idPhoto").style.backgroundImage) $("#idPhoto").style.backgroundImage = 'url("assets/patch-meridian.webp")'; $("#idName").textContent = name;
  $("#idCat").textContent = (SUB && SUB.submitted && store.get("rb_cat", "")) ? store.get("rb_cat", "") + " (demandée)" : "En attente d'affectation";
  $("#idMc").textContent = ME.minecraft_username || "Non liée";
  $("#idMrz").textContent = ("P<MRD" + plain(name) + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, 44) + " " + (plain(no) + "<<<<<<<<<<<<<<<<<<<<").slice(0, 20);
  const sent = SUB && SUB.submitted;
  const steps = [["Demande déposée", sent ? "Reçue" : "À déposer"], ["Examen", sent ? "En cours" : ""], ["Affectation", "Réponse sur Discord"], ["Embarquement", launchLabel().long]];
  $("#track").innerHTML = steps.map(([t, s], i) => `<li class="${sent ? (i === 0 ? "done" : i === 1 ? "now" : "") : (i === 0 ? "now" : "")}">${t}<small>${esc(s)}</small></li>`).join("");
  $("#mcTxt").innerHTML = ME.minecraft_username ? `Liée à <b>${esc(ME.minecraft_username)}</b>. Pour en changer, tapez <b>/link</b> sur le serveur et saisissez le nouveau code.` : "Tapez <b>/link</b> sur le serveur, puis saisissez ici le code à 6 chiffres (valable 5 minutes).";
  const msgs = store.get("rb_msgs", []) || []; $("#msgPanel").hidden = !msgs.length;
  $("#msgs").innerHTML = msgs.map(m => `<div class="minuit-msg">${esc(m.text)}</div><p class="hint">Reçu le ${esc(shortDate(m.at))} · expéditeur inconnu</p>`).join("");
  try { SESS = await api("/me/sessions"); } catch { SESS = null; }
  const cur = SESS && SESS.current_session_id, ua = s => (String(s || "").match(/Firefox|Edg|OPR|Chrome|Safari/) || ["Navigateur"])[0];
  $("#sessList").innerHTML = SESS ? (SESS.sessions || []).filter(x => !x.revoked_at).map(x => `<li><span>${esc(new Date(String(x.created_at).replace(" ", "T") + (/[Z+]/.test(x.created_at) ? "" : "Z")).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }))} · ${esc(ua(x.user_agent))}${x.id === cur ? " <b>(cet appareil)</b>" : ""}</span>${x.id === cur ? "" : `<button class="mini" type="button" data-rv="${esc(x.id)}">Révoquer</button>`}</li>`).join("") : "<li>Sessions indisponibles.</li>";
}
$("#sessList").addEventListener("click", async e => { const id = e.target.dataset && e.target.dataset.rv; if (!id) return; try { await api("/me/sessions/" + encodeURIComponent(id), { method: "DELETE" }); toast("Session révoquée."); renderDossier(); } catch (x) { toast(x.message, true); } });
$("#linkForm").addEventListener("submit", async e => {
  e.preventDefault(); const code = $("#linkCode").value.trim();
  if (!/^\d{6}$/.test(code)) { toast("Le code fait 6 chiffres.", true); return; }
  try { const d = await api("/link/confirm", { method: "POST", body: { code } }); toast("Empreinte liée : " + (d.minecraft_username || "") + "."); $("#linkCode").value = ""; await refreshMe(); }
  catch (x) { toast(x.message, true); }
});
$("#logout").addEventListener("click", async () => {
  try { if (SESS && SESS.current_session_id && !PREVIEW) await api("/me/sessions/" + encodeURIComponent(SESS.current_session_id), { method: "DELETE" }); } catch {}
  store.set(TK, null); ME = null; ADMIN = false; SUB = null; renderAuth(); toast("Vous êtes déconnecté."); location.hash = "programme";
});

/* ================================================================ Minuit */
let minuitT = null;
function armMinuit() {
  clearTimeout(minuitT);
  if (CT.texts.minuit === "off" || store.get("rb_minuit", false)) return;
  minuitT = setTimeout(async () => {
    if (!$("#hrp").hidden || !$("#gate").hidden || document.hidden || current === "intranet") { armMinuit(); return; }
    store.set("rb_minuit", true);
    const text = CT.texts.minuitMsg || DEF.texts.minuitMsg;
    store.set("rb_msgs", [...(store.get("rb_msgs", []) || []), { text, at: new Date().toISOString() }]);
    if (!RM) { document.body.classList.add("glitch"); await sleep(1400); document.body.classList.remove("glitch"); }
    const box = $("#intrusion"), out = $("#intrMsg"); box.hidden = false; out.textContent = "";
    for (const ch of text) { out.textContent += ch; await sleep(RM ? 0 : ch === "\n" ? 260 : 34); }
    $("#intrX").focus();
  }, 45000);
}
$("#intrX").addEventListener("click", () => { $("#intrusion").hidden = true; toast("Message archivé dans votre dossier passager."); });

/* ================================================================ intranet (administration) */
const AREAS = ["Mod", "Build", "Lore", "Site et console", "Event"];
const COLS = [["todo", "À faire"], ["doing", "En cours"], ["test", "À tester en jeu"], ["done", "Fait"], ["drop", "Abandonné"]];
const BACKLOG = [
  ["Bilan de l'eau : 4 à 5 réservoirs ou missions d'eau", "Mod", "doing", 2], ["Anciennes tables d'autopsie à casser et reposer", "Mod", "todo", 3],
  ["Tester en jeu : éjection d'une grosse section d'anneau", "Mod", "test", 1], ["Tester en jeu : charge serveur des caméras", "Mod", "test", 2],
  ["Tester en jeu : brouillage et écoutes Simple Voice Chat", "Mod", "test", 2], ["Tester en jeu : lecteurs de carte", "Mod", "test", 2],
  ["Tester en jeu : puce en survie après une mort", "Mod", "test", 2], ["Lecteurs de carte, cartes d'accès, portes sans courant", "Mod", "done", 2],
  ["Éjection jamais vers le bas, croisière, nettoyage", "Mod", "done", 2], ["Puce et LIFEPACK en créatif", "Mod", "done", 2],
  ["Ordres de réparation depuis la console", "Site et console", "drop", 3], ["Secret CLOUDFLARE_API_TOKEN sur rebirthmodV2", "Site et console", "todo", 1],
  ["Jeton GitHub des serveurs (autoUpdate) avec accès à rebirthmodV2", "Site et console", "todo", 1], ["Supprimer la branche vanilla-ref de l'ancien dépôt", "Site et console", "todo", 2],
  ["Cocher les terminaux de la passerelle, déclarer les sections éjectables", "Site et console", "todo", 2], ["Brancher le site sur ReLink (formulaire, permission, Discord)", "Site et console", "doing", 1],
  ["Coque Meridian v4", "Build", "done", 2], ["Plan d'aménagement intérieur (ponts de 7 blocs)", "Build", "doing", 1],
  ["Métro central et stations des moyeux", "Build", "todo", 2], ["Mess sous le dôme avant", "Build", "todo", 2], ["Passerelle sur deux niveaux et quartiers du capitaine", "Build", "todo", 2],
  ["Atrium jardin sous verrière", "Build", "todo", 2], ["Hangar à vaisseaux et ses trappes", "Build", "todo", 2], ["Baies à drones dans les ailerons", "Build", "todo", 3],
  ["Aligner le dossier d'organisation sur le canon", "Lore", "todo", 2], ["Console : 7 ponts, anneaux Alpha, Bêta, Gamma", "Lore", "todo", 2],
  ["Attribuer les 22 personnages spéciaux", "Event", "todo", 2], ["Fixer la date du premier départ", "Event", "todo", 1], ["Rédiger et publier les conditions de passage", "Event", "todo", 1],
];
let areaF = "Toutes", dragId = null;
async function saveKey(key, val, ok) {
  try { await api("/admin/site/content/" + key, { method: "PUT", body: val }); CT[key] = val; if (!PREVIEW) store.set("rb_content_cache", Object.assign(store.get("rb_content_cache", {}) || {}, { [key]: val })); renderAll(); if (ok) toast(ok); return true; }
  catch (x) { toast("Enregistrement refusé : " + x.message, true); return false; }
}
$("#admTabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; $$("#admTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); $$("#admBody [data-p]").forEach(p => p.hidden = p.dataset.p !== b.dataset.t); });
function renderAdmin() {
  $("#admLock").hidden = ADMIN; $("#admBody").hidden = !ADMIN;
  if (!ADMIN) { $("#admLockP").textContent = ME ? "Ce compte n'a pas la permission rebirth.edit. Elle se donne dans le panel ReLink." : "Identifiez-vous avec un compte de l'organisation."; $("#admLock .btn").hidden = !!ME; return; }
  const T = (CT.dev || []).slice(), live = T.filter(t => t.status !== "drop"), done = live.filter(t => t.status === "done").length, nx = nextSession();
  $("#kpis").innerHTML = `<div><b>${live.length ? Math.round(done * 100 / live.length) : 0} %</b><span>des tâches actives faites</span></div><div><b>${T.filter(t => t.status === "doing").length}</b><span>en cours</span></div><div><b>${T.filter(t => t.status === "test").length}</b><span>à tester en jeu</span></div><div><b>${T.filter(t => t.prio === 1 && !["done", "drop"].includes(t.status)).length}</b><span>urgentes ouvertes</span></div><div><b>${nx ? "Saut " + nx.n : "—"}</b><span>${nx && nx.date ? esc(fmtDate(nx.date, false)) : "prochaine session sans date"}</span></div>`;
  $("#prog").innerHTML = AREAS.map(a => { const L = live.filter(t => t.area === a), d = L.filter(t => t.status === "done").length; return `<div class="r"><span>${a}</span><div class="bar-g"><i style="width:${L.length ? Math.round(d * 100 / L.length) : 0}%"></i></div><span>${d}/${L.length}</span></div>`; }).join("");
  $("#importBacklog").hidden = T.length > 0;
  $("#areaChips").innerHTML = ["Toutes", ...AREAS].map(a => `<button class="chip" type="button" data-a="${a}" aria-pressed="${a === areaF}">${a}</button>`).join("");
  const F = T.filter(t => areaF === "Toutes" || t.area === areaF).sort((a, b) => (a.prio || 2) - (b.prio || 2) || (b.at || 0) - (a.at || 0));
  $("#kb").innerHTML = COLS.map(([k, l]) => { const C = F.filter(t => (t.status || "todo") === k); return `<div class="col" data-col="${k}"><h4><span>${l}</span><span>${C.length}</span></h4>${C.map(t => `<div class="card" draggable="true" data-id="${esc(t.id)}"><div class="m"><span class="tag">${esc(t.area)}</span><span class="p${t.prio || 2}">${t.prio === 1 ? "Urgent" : t.prio === 3 ? "Plus tard" : "Normal"}</span></div><div class="t">${esc(t.title)}</div>${t.note ? `<div class="n">${esc(t.note)}</div>` : ""}<div class="acts"><select data-mv="${esc(t.id)}" aria-label="État">${COLS.map(([k2, l2]) => `<option value="${k2}"${k2 === (t.status || "todo") ? " selected" : ""}>${l2}</option>`).join("")}</select><button class="mini" type="button" data-ed="${esc(t.id)}">Modifier</button></div></div>`).join("")}</div>`; }).join("");
  renderSessEdit(); fillTexts(); renderListEd();
}
function setTask(id, patch) { const L = (CT.dev || []).slice(), i = L.findIndex(t => t.id === id); const t = Object.assign({}, i >= 0 ? L[i] : {}, patch, { id, at: Date.now() }); if (i >= 0) L[i] = t; else L.push(t); return saveKey("dev", L); }
$("#areaChips").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) { areaF = b.dataset.a; renderAdmin(); } });
$("#importBacklog").addEventListener("click", () => saveKey("dev", BACKLOG.map(([title, area, status, prio], i) => ({ id: uid() + i, title, area, status, prio, note: "", at: Date.now() - i })), "Backlog importé.").then(renderAdmin));
$("#kb").addEventListener("change", e => { const s = e.target.closest("[data-mv]"); if (s) setTask(s.dataset.mv, { status: s.value }).then(renderAdmin); });
$("#kb").addEventListener("click", e => { const b = e.target.closest("[data-ed]"); if (b) taskDlg(b.dataset.ed); });
$("#kb").addEventListener("dragstart", e => { const c = e.target.closest(".card"); if (!c) return; dragId = c.dataset.id; c.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", dragId); } catch {} });
$("#kb").addEventListener("dragend", e => { e.target.closest(".card")?.classList.remove("dragging"); $$(".col").forEach(c => c.classList.remove("drop")); });
$("#kb").addEventListener("dragover", e => { const c = e.target.closest(".col"); if (!c) return; e.preventDefault(); $$(".col").forEach(x => x.classList.toggle("drop", x === c)); });
$("#kb").addEventListener("drop", e => { const c = e.target.closest(".col"); if (!c || !dragId) return; e.preventDefault(); const t = (CT.dev || []).find(x => x.id === dragId); if (t && t.status !== c.dataset.col) setTask(dragId, { status: c.dataset.col }).then(renderAdmin); dragId = null; });
$("#addTask").addEventListener("click", () => taskDlg(null));
function taskDlg(id) {
  const t = id ? (CT.dev || []).find(x => x.id === id) : { title: "", area: areaF !== "Toutes" ? areaF : "Mod", status: "todo", prio: 2, note: "" }; if (!t) return;
  const d = document.createElement("div"); d.className = "dlg";
  d.innerHTML = `<form class="form"><h3>${id ? "Modifier la tâche" : "Nouvelle tâche"}</h3><label class="field"><span>Intitulé</span><input name="title" maxlength="140" required></label><div class="two"><label class="field"><span>Chantier</span><select name="area">${AREAS.map(a => `<option>${a}</option>`).join("")}</select></label><label class="field"><span>Priorité</span><select name="prio"><option value="1">Urgent</option><option value="2">Normal</option><option value="3">Plus tard</option></select></label></div><label class="field"><span>État</span><select name="status">${COLS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><label class="field"><span>Notes</span><textarea name="note" maxlength="1500"></textarea></label><div class="acts">${id ? '<button class="btn ghost sm" type="button" data-x="del">Supprimer</button>' : ""}<button class="btn ghost sm" type="button" data-x="no">Annuler</button><button class="btn sm" type="submit">Enregistrer</button></div></form>`;
  const f = $("form", d); f.title.value = t.title || ""; f.area.value = t.area || "Mod"; f.prio.value = String(t.prio || 2); f.status.value = t.status || "todo"; f.note.value = t.note || "";
  const close = () => { d.remove(); removeEventListener("keydown", ek); }, ek = e => { if (e.key === "Escape") close(); }; addEventListener("keydown", ek);
  d.addEventListener("click", async e => { if (e.target === d) return close(); const x = e.target.closest("[data-x]"); if (!x) return; if (x.dataset.x === "no") close(); if (x.dataset.x === "del") { if (x.dataset.sure) { await saveKey("dev", (CT.dev || []).filter(t => t.id !== id), "Tâche supprimée."); close(); renderAdmin(); } else { x.dataset.sure = 1; x.textContent = "Confirmer la suppression"; } } });
  f.addEventListener("submit", async e => { e.preventDefault(); if (!f.title.value.trim()) return; await setTask(id || uid(), { title: f.title.value.trim(), area: f.area.value, prio: +f.prio.value, status: f.status.value, note: f.note.value.trim() }); close(); renderAdmin(); });
  document.body.append(d); f.title.focus();
}
let sessDirty = false;
function renderSessEdit() { if (sessDirty) return; $("#sedit").innerHTML = sessArr().map(s => `<div class="s" data-n="${s.n}"><b>Saut ${s.n}</b><input type="datetime-local" aria-label="Date de la session ${s.n}" value="${esc(s.date)}"><select aria-label="État de la session ${s.n}"><option value="plan"${s.status !== "done" ? " selected" : ""}>À venir</option><option value="done"${s.status === "done" ? " selected" : ""}>Jouée</option></select><input type="text" maxlength="80" placeholder="Note publique, en roleplay (facultatif)" aria-label="Note de la session ${s.n}" value="${esc(s.title)}"></div>`).join(""); }
$("#sedit").addEventListener("input", () => sessDirty = true);
$("#saveSess").addEventListener("click", async () => { const L = $$("#sedit .s").map(r => { const i = $$("input", r); return { n: +r.dataset.n, date: i[0].value, status: $("select", r).value, title: i[1].value.trim() }; }); if (await saveKey("sessions", L, "Sessions enregistrées.")) { sessDirty = false; renderAdmin(); } });
$("#newsForm").addEventListener("submit", async e => { e.preventDefault(); const t = $("#nTitle").value.trim(), b = $("#nBody").value.trim(); if (!t || !b) return; if (await saveKey("news", [{ id: uid(), title: t, body: b, at: Date.now() }, ...(CT.news || [])].slice(0, 30), "Communiqué publié.")) { $("#nTitle").value = ""; $("#nBody").value = ""; } });
$("#newsAdm").addEventListener("click", e => { const b = e.target.closest("[data-delnews]"); if (b) saveKey("news", (CT.news || []).filter(n => n.id !== b.dataset.delnews), "Communiqué retiré."); });
let textsDirty = false;
function fillTexts() { if (textsDirty) return; const T = CT.texts; $("#tStatut").value = T.statut || "bientot"; $("#tDepart").value = T.depart || ""; $("#tHoraires").value = T.horaires || ""; $("#tDiscord").value = T.discord || ""; $("#tModpack").value = T.modpack || ""; $("#tServeur").value = T.serveur || ""; $("#tMinuit").value = T.minuit || "on"; $("#tMinuitMsg").value = T.minuitMsg || ""; }
$("#textsForm").addEventListener("input", () => textsDirty = true);
$("#textsForm").addEventListener("submit", async e => {
  e.preventDefault();
  for (const id of ["#tDiscord", "#tModpack"]) { const v = $(id).value.trim(); if (v && !safeUrl(v)) { toast("Les liens doivent commencer par https://", true); return; } }
  const v = { statut: $("#tStatut").value, depart: $("#tDepart").value, horaires: $("#tHoraires").value.trim(), discord: $("#tDiscord").value.trim(), modpack: $("#tModpack").value.trim(), serveur: $("#tServeur").value.trim(), minuit: $("#tMinuit").value, minuitMsg: $("#tMinuitMsg").value.trim() || DEF.texts.minuitMsg };
  if (await saveKey("texts", v, "Informations enregistrées.")) textsDirty = false;
});
let edRules = null, edFaq = null;
function renderListEd() {
  if (!edRules) edRules = (CT.rules || []).map(r => ({ ...r })); if (!edFaq) edFaq = (CT.faq || []).map(r => ({ ...r }));
  $("#rulesEd").innerHTML = edRules.map((r, i) => `<div class="it" data-i="${i}"><input data-f="t" maxlength="90" placeholder="Titre de l'article" value="${esc(r.t)}"><textarea data-f="d" maxlength="900" placeholder="Texte de l'article">${esc(r.d)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("") || '<p class="hint">Aucun article pour l\'instant.</p>';
  $("#faqEd").innerHTML = edFaq.map((r, i) => `<div class="it" data-i="${i}"><input data-f="q" maxlength="140" placeholder="Question" value="${esc(r.q)}"><textarea data-f="a" maxlength="900" placeholder="Réponse de l'agent (ajoutez « HRP : » pour les infos joueurs)">${esc(r.a)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("");
}
const bindEd = (sel, get) => { $(sel).addEventListener("input", e => { const it = e.target.closest(".it"), f = e.target.dataset.f; if (it && f) get()[+it.dataset.i][f] = e.target.value; }); $(sel).addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { get().splice(+b.dataset.rm, 1); renderListEd(); } }); };
bindEd("#rulesEd", () => edRules); bindEd("#faqEd", () => edFaq);
$("#addRule").addEventListener("click", () => { edRules.push({ t: "", d: "" }); renderListEd(); $("#rulesEd .it:last-child input").focus(); });
$("#addFaq").addEventListener("click", () => { edFaq.push({ q: "", a: "" }); renderListEd(); $("#faqEd .it:last-child input").focus(); });
$("#saveRules").addEventListener("click", () => saveKey("rules", edRules.filter(r => r.t || r.d), "Conditions enregistrées."));
$("#saveFaq").addEventListener("click", () => saveKey("faq", edFaq.filter(r => r.q && r.a), "Questions enregistrées."));

/* ================================================================ démarrage */
function renderAll() {
  renderFlip(); renderNews(); renderVoyage(); renderHrp(); renderRules(); renderChatQ();
  if (current === "embarquement") renderApply();
  if (current === "intranet") renderAdmin();
  if (current === "dossier") renderDossier();
}
renderAll(); buildRoute();
(async () => {
  if (!store.get("rb_gate", false) && !RM) gateOpen = true;
  await oauthCallback();
  route();
  const contentP = loadContent();
  if (!store.get("rb_gate", false) && !RM) gateOpen = true;
  const gate = runGate(false, contentP);
  await Promise.all([contentP, loadMe()]);
  renderAuth(); renderAll(); if (current) enter(current);
  await gate; if ($("#gate").hidden) armMinuit();
})();

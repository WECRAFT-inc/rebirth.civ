/* Rebirth Project · site de l'événement
   Comptes, candidatures et contenu passent par le Worker ReLink (le même que l'Emeraldian Express et ReLaunch). */
const CONFIG = {
  api: "https://relink-auth.refugeemeraudien-direction.workers.dev",
  discordClientId: "1333801116692910172",
  formType: "rebirth",        // type de formulaire ReLink (panel ReLink › Formulaires)
  scope: "rebirth",           // portée des permissions
  editPerm: "rebirth.edit",   // permission d'administration du site
  liveHosts: /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/,  // ailleurs (aperçu Claude), le site passe en mode aperçu
};

/* ---------------------------------------------------------------- outils */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} },
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const safeUrl = u => /^https:\/\//i.test(String(u || "")) ? String(u) : "";
function toast(msg, err) {
  const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
  $("#toasts").append(t); setTimeout(() => t.remove(), 4200);
}
const fmtDate = (iso, time = true) => {
  if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return "";
  const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return time && String(iso).length > 10 ? s + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : s;
};
const shortDate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); };

/* ---------------------------------------------------------------- aperçu (?apercu) */
const PREVIEW = new URLSearchParams(location.search).has("apercu") || !CONFIG.liveHosts.test(location.hostname);
if (PREVIEW) $("#apercuBar").hidden = false, document.documentElement.style.setProperty("--hh", "68px");

/* ---------------------------------------------------------------- données publiques */
const GROUPS = [
  { id: "Équipage", n: 81, img: "officier", tenues: [["officier", "Officier d'équipage"], ["equipage", "Équipage"], ["pilote", "Pilote"], ["ingenieur", "Ingénieur"], ["technicien", "Technicien"], ["communications", "Communications"], ["securite", "Sécurité"], ["medecin_bord", "Médecin de bord"], ["scientifique", "Scientifique"], ["explorateur", "Explorateur"]],
    d: "Fait marcher le vaisseau : passerelle, ingénierie, sécurité, communications, sciences.", jobs: "Capitaine, pilote, ingénieur énergie, technicien coque et EVA, agent de sécurité, officier comms" },
  { id: "Armée", n: 45, img: "armee", tenues: [["armee", "Armée"], ["armee_officier", "Officier de l'armée"]],
    d: "Le 2e bataillon fédéral. Garde, intervention, éclaireurs de surface.", jobs: "Garde de l'armurerie, éclaireur de surface, section d'intervention, démineur" },
  { id: "Travailleurs", n: 60, img: "mineur", tenues: [["mineur", "Mineur"], ["raffineur", "Raffineur"], ["constructeur", "Constructeur d'avant-poste"], ["agronome", "Agronome"], ["cuisinier", "Cuisine"], ["medecin", "Médecin"], ["infirmier", "Infirmier"], ["pompier", "Pompier-secouriste"], ["entretien", "Entretien"]],
    d: "Ils paient leur passage en travaillant : mines, raffinerie, cultures, soins, cuisine.", jobs: "Mineur, raffineur, fermier hydroponique, cuisinier, infirmier, pompier-secouriste" },
  { id: "Colons", n: 114, img: "colon", tenues: [["colon", "Colon"]],
    d: "Ceux qui fonderont la colonie. Onze nations, mille raisons d'être là.", jobs: "Enseignant, journaliste de bord, commerçant, bricoleur, urbaniste, artiste" },
];
const PLACES = [
  ["La passerelle", "À l'avant de la tour, sur deux niveaux. On y décide des sauts."],
  ["Le Mess", "Sous le grand dôme vitré de la proue."],
  ["Le métro central", "Il parcourt l'axe du vaisseau, avec une station dans chaque moyeu."],
  ["L'atrium jardin", "Une salle ronde plantée, sur plusieurs ponts, sous une verrière."],
  ["Anneau Alpha", "Accueil et quartiers des colons."],
  ["Anneau Bêta", "Agriculture et production."],
  ["Anneau Gamma", "Habitat, école, recherche."],
  ["Le hangar", "Sous la proue, ouvert sur le vide par de grandes trappes."],
  ["Les baies à drones", "Dans les ailerons, desservies par des ascenseurs."],
];
const DEF = {
  texts: { statut: "bientot", depart: "", horaires: "", discord: "", modpack: "", serveur: "" },
  rules: [],
  faq: [
    { q: "Comment participer ?", a: "En envoyant une candidature depuis la page Candidater, après connexion avec Discord. L'organisation répond sur Discord." },
    { q: "Faut-il connaître l'histoire avant de venir ?", a: "Non. L'univers se découvre à bord, par les rapports, les transmissions et les autres joueurs." },
    { q: "Puis-je choisir mon rôle ?", a: "Vous indiquez le groupe et le poste qui vous tentent. L'organisation attribue les rôles pour que l'équipage soit complet et équilibré." },
    { q: "Quelle version de Minecraft ?", a: "Minecraft Java 1.21.1 avec NeoForge et le modpack Rebirth, dont le lien est donné aux joueurs retenus." },
    { q: "Combien de temps dure l'événement ?", a: "Neuf sessions de 3 h 30, une par saut du vaisseau, en deux quarts (jour et nuit)." },
    { q: "Pourquoi lier mon compte Minecraft ?", a: "Pour que votre personnage, votre poste et vos accès vous suivent automatiquement sur le serveur." },
  ],
  news: [],
  sessions: [],
  dev: [],
};
let CT = structuredClone(DEF);

/* ---------------------------------------------------------------- API ReLink */
const TK = "rb_token";
const token = () => store.get(TK, "");
async function api(path, o = {}) {
  if (PREVIEW) return previewApi(path, o);
  const t = o.auth === false ? "" : token(), h = { Accept: "application/json" };
  let body;
  if (o.body !== undefined) { h["Content-Type"] = "application/json"; body = JSON.stringify(o.body); }
  if (t) h.Authorization = "Bearer " + t;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
  let r;
  try { r = await fetch(CONFIG.api + path, { method: o.method || "GET", headers: h, body, signal: ctl.signal, cache: "no-store" }); }
  catch { clearTimeout(tm); const e = new Error("Service de connexion injoignable. Réessayez dans un instant."); e.net = true; throw e; }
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
/* aperçu : tout reste dans le navigateur */
function previewApi(path, o) {
  const P = store.get("rb_apercu", { content: {}, submitted: false, mc: null });
  const save = () => store.set("rb_apercu", P);
  const m = o.method || "GET";
  if (path === "/me") return Promise.resolve({ pseudo: "Passager d'essai", avatar_url: "", minecraft_username: P.mc });
  if (path.startsWith("/me/permissions")) return Promise.resolve({ permissions: [CONFIG.editPerm] });
  if (path === "/me/sessions") return Promise.resolve({ current_session_id: "a", sessions: [{ id: "a", created_at: new Date().toISOString(), user_agent: navigator.userAgent }] });
  if (path === "/site/content") return Promise.resolve({ data: P.content });
  if (path.startsWith("/admin/site/content/")) { P.content[path.split("/").pop()] = o.body; save(); return Promise.resolve({ ok: true }); }
  if (path.startsWith("/submission/")) { if (m === "POST") return Promise.resolve({ ok: true }); return Promise.resolve({ submitted: P.submitted }); }
  if (path.startsWith("/forms/")) { P.submitted = true; save(); return Promise.resolve({ ok: true }); }
  if (path === "/link/confirm") { P.mc = "Joueur_" + o.body.code.slice(0, 3); save(); return Promise.resolve({ minecraft_username: P.mc }); }
  return Promise.resolve({});
}

/* ---------------------------------------------------------------- connexion */
let ME = null, ADMIN = false, SUB = null, SESS = null;
const REDIRECT = () => location.origin + location.pathname;
function login(ret) {
  if (PREVIEW) { store.set(TK, "apercu"); boot(); return; }
  const s = crypto.randomUUID(); ss.set("rb_state", s); ss.set("rb_ret", ret || "compte");
  location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: CONFIG.discordClientId, response_type: "code", redirect_uri: REDIRECT(), scope: "identify email", state: s, prompt: "none" });
}
async function oauthCallback() {
  const q = new URLSearchParams(location.search), code = q.get("code");
  if (!code && !q.get("error")) return;
  const ok = q.get("state") && q.get("state") === ss.get("rb_state"); ss.set("rb_state", null);
  const ret = ss.get("rb_ret") || "compte"; ss.set("rb_ret", null);
  history.replaceState(null, "", location.pathname + "#" + ret);
  if (!code || !ok) { toast("Connexion annulée.", true); return; }
  try {
    const d = await api("/auth/discord", { method: "POST", body: { code, redirect_uri: REDIRECT() }, auth: false });
    store.set(TK, d.access_token);
    toast(d.is_new_user ? "Bienvenue à bord, " + (d.pseudo || "passager") + "." : "Content de vous revoir, " + (d.pseudo || "passager") + ".");
  } catch (e) { toast(e.message, true); }
}
async function loadMe() {
  ME = null; ADMIN = false; SUB = null;
  if (!token()) return;
  try { ME = await api("/me"); } catch { ME = null; return; }
  try { const p = await api("/me/permissions?scope=" + CONFIG.scope, { keep: true }); const L = p.permissions || []; ADMIN = L.includes(CONFIG.editPerm) || L.includes("admin.access"); } catch { ADMIN = false; }
  try { SUB = await api("/submission/" + CONFIG.formType, { keep: true }); } catch (e) { SUB = { error: e.message }; }
}
function avatar(el, u) {
  el.style.backgroundImage = u && safeUrl(u.avatar_url) ? `url("${u.avatar_url}")` : "";
  if (!(u && u.avatar_url)) el.textContent = "";
}
function renderAuth() {
  const a = $("#acct");
  a.classList.toggle("in", !!ME);
  if (ME) { avatar($("#acctAv"), ME); $("#acctTx").textContent = ME.pseudo || "Mon espace"; a.setAttribute("aria-label", "Mon espace"); }
  else { $("#acctAv").style.backgroundImage = ""; $("#acctTx").textContent = "Connexion"; a.setAttribute("aria-label", "Connexion"); }
  $("#navAdmin").hidden = !ADMIN;
  const submitted = SUB && SUB.submitted;
  $$("[data-cta]").concat($("#ctaTop")).forEach(b => { b.textContent = submitted ? "Mon espace" : "Candidater"; b.href = submitted ? "#compte" : "#candidater"; });
  moveInk();
}
document.addEventListener("click", e => { const b = e.target.closest("[data-login]"); if (b) login(b.dataset.login); });

/* ---------------------------------------------------------------- contenu */
async function loadContent() {
  if (!PREVIEW) { const c = store.get("rb_content_cache", null); if (c) applyContent(c); }
  try { const r = await api("/site/content", { auth: false }); const d = (r && r.data) || {}; store.set("rb_content_cache", d); applyContent(d); }
  catch {}
}
function applyContent(d) {
  CT = structuredClone(DEF);
  for (const k of Object.keys(DEF)) if (d && d[k] != null) CT[k] = k === "texts" ? Object.assign({}, DEF.texts, d[k]) : d[k];
  if (!Array.isArray(CT.faq) || !CT.faq.length) CT.faq = DEF.faq;
  renderAll();
}

/* ---------------------------------------------------------------- routage */
const VIEWS = ["accueil", "evenement", "vaisseau", "reglement", "faq", "candidater", "compte", "admin", "mentions"];
let current = null;
function route() {
  let v = location.hash.slice(1) || "accueil";
  if (!VIEWS.includes(v)) v = "accueil";
  if (v === current) return;
  const swap = () => {
    $$(".view").forEach(s => s.hidden = s.id !== "v-" + v);
    current = v;
    document.title = (v === "accueil" ? "Rebirth Project · Meridian III" : $("#v-" + v).dataset.title + " · Rebirth Project");
    $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.v === v));
    moveInk(); scrollTo({ top: 0, behavior: "instant" }); onTop();
    $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
    enter(v);
  };
  if (document.startViewTransition && !RM && current) document.startViewTransition(swap); else swap();
}
function moveInk() {
  const a = $("#nav a.on:not([hidden])"), ink = $("#ink");
  if (!a || innerWidth <= 1180) { ink.style.opacity = 0; return; }
  ink.style.opacity = 1; ink.style.width = a.offsetWidth - 24 + "px"; ink.style.transform = `translateX(${a.offsetLeft + 12}px)`;
}
function onTop() { $("#top").classList.toggle("solid", scrollY > 40 || current !== "accueil"); }
addEventListener("scroll", onTop, { passive: true });
addEventListener("resize", moveInk);
addEventListener("hashchange", route);
$("#burger").addEventListener("click", () => { const o = $("#nav").classList.toggle("open"); $("#burger").setAttribute("aria-expanded", o); });

function enter(v) {
  if (v === "accueil") initHero();
  if (v === "vaisseau") initViewer();
  if (v === "candidater") renderApply();
  if (v === "compte") renderAccount();
  if (v === "admin") renderAdmin();
}

/* ---------------------------------------------------------------- accueil */
const STATUTS = { bientot: ["Candidatures bientôt ouvertes", ""], ouvertes: ["Candidatures ouvertes", "open"], fermees: ["Candidatures fermées", "closed"], complet: ["Équipage au complet", "closed"] };
let cdTimer = null;
function renderStatus() {
  const [lbl, cls] = STATUTS[CT.texts.statut] || STATUTS.bientot;
  const p = $("#statusPill"); p.className = "pill " + cls; p.querySelector("b").textContent = lbl;
  clearInterval(cdTimer);
  let iso = CT.texts.depart, what = "Départ";
  const nx = nextSession(); if (!iso && nx && nx.date) { iso = nx.date; what = "Session " + nx.n; }
  const t = iso ? new Date(iso) : null;
  if (!t || isNaN(t)) { $("#departLbl").textContent = "Départ : date à annoncer"; $("#cd").hidden = true; return; }
  $("#departLbl").textContent = what + " : " + fmtDate(iso);
  const pad = n => String(n).padStart(2, "0");
  const tick = () => {
    let ms = t - Date.now();
    if (ms <= 0) { $("#cd").hidden = true; clearInterval(cdTimer); return; }
    const d = Math.floor(ms / 864e5); ms %= 864e5; const h = Math.floor(ms / 36e5); ms %= 36e5; const m = Math.floor(ms / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    $("#cd").hidden = false; $("#cd").textContent = `${d} j ${pad(h)} h ${pad(m)} min ${pad(s)} s`;
  };
  tick(); cdTimer = setInterval(tick, 1000);
}
let heroDone = false;
async function initHero() {
  if (heroDone) return; heroDone = true;
  const el = $("#heroShip");
  try {
    const { createViewer } = await import("./viewer3d.js");
    await createViewer(el, { interactive: false, reduced: RM, view: "trois", fov: 24, tilt: -0.08 });
  } catch (e) { el.classList.add("no3d"); console.warn("3D indisponible :", e); }
}
$$(".screen-tabs button").forEach(b => b.addEventListener("click", () => {
  $$(".screen-tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  const img = $("#shot"); img.style.opacity = 0;
  const alt = { alertes: "Console de bord Meridian : alertes critiques en cours", carte: "Console de bord Meridian : carte interstellaire et route du vaisseau", manuel: "Console de bord Meridian : manuel de bord, distribution de l'air" }[b.dataset.shot];
  setTimeout(() => { img.src = "assets/console/" + b.dataset.shot + ".webp"; img.alt = alt; img.onload = () => img.style.opacity = 1; }, 180);
}));
function renderGroups() {
  $("#groups").innerHTML = GROUPS.map((g, gi) => `<article class="grp" data-g="${gi}">
    <div class="grp-fig"><img src="assets/tenues/${g.img}.webp" alt="Tenue ${esc(g.tenues[0][1])}" width="130" height="200" loading="lazy"></div>
    <div class="grp-head"><h3>${g.id}</h3><b>${g.n}</b></div>
    <p>${g.d}</p>
    <p class="jobs">${g.jobs}</p>
    ${g.tenues.length > 1 ? `<div class="grp-role" aria-live="polite">${esc(g.tenues[0][1])}</div><div class="grp-thumbs" role="group" aria-label="Tenues ${g.id}">${g.tenues.map((t, i) => `<button type="button" aria-pressed="${i === 0}" data-t="${t[0]}" data-l="${esc(t[1])}" title="${esc(t[1])}"><img src="assets/tenues/${t[0]}.webp" alt="${esc(t[1])}" loading="lazy" width="27" height="42"></button>`).join("")}</div>` : `<div class="grp-role">${g.tenues[0][1]}</div>`}
  </article>`).join("");
}
$("#groups").addEventListener("click", e => {
  const b = e.target.closest(".grp-thumbs button"); if (!b) return;
  const card = b.closest(".grp"), img = $(".grp-fig img", card);
  $$(".grp-thumbs button", card).forEach(x => x.setAttribute("aria-pressed", x === b));
  $(".grp-role", card).textContent = b.dataset.l;
  img.classList.add("swap");
  setTimeout(() => { img.src = "assets/tenues/" + b.dataset.t + ".webp"; img.alt = "Tenue " + b.dataset.l; img.classList.remove("swap"); }, 200);
});
function renderNews() {
  const L = (CT.news || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  $("#newsWrap").hidden = !L.length;
  const row = n => `<article><time>${esc(shortDate(new Date(n.at).toISOString()))}</time><div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></div></article>`;
  $("#news").innerHTML = L.slice(0, 4).map(row).join("");
  $("#newsAdm").innerHTML = L.map(n => row(n).replace("</div></article>", `<button class="mini" type="button" data-delnews="${esc(n.id)}">Retirer</button></div></article>`)).join("") || '<p class="hint">Aucune annonce publiée.</p>';
}

/* saut : les images réelles du saut hyperespace du mod, pilotées par le défilement */
const FRAMES = 50, frames = []; let jumpReady = false;
function loadFrames() {
  if (jumpReady) return; jumpReady = true;
  for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = "async"; im.src = `assets/saut/${String(i).padStart(2, "0")}.webp`; frames.push(im); }
}
const jumpCv = $("#jumpCv"), jcx = jumpCv.getContext("2d");
let lastF = -1;
function drawJump() {
  const box = $("#jump"); if (!box || current !== "accueil") return;
  const r = box.getBoundingClientRect(), total = r.height - innerHeight;
  if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return;
  loadFrames();
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
  const f = Math.min(FRAMES - 1, Math.floor(p * FRAMES));
  const W = jumpCv.clientWidth, H = jumpCv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (jumpCv.width !== Math.round(W * dpr)) { jumpCv.width = Math.round(W * dpr); jumpCv.height = Math.round(H * dpr); lastF = -1; }
  if (f !== lastF) {
    const im = frames[f];
    if (im && im.complete && im.naturalWidth) {
      const s = Math.max(jumpCv.width / im.naturalWidth, jumpCv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      jcx.drawImage(im, (jumpCv.width - w) / 2, (jumpCv.height - h) / 2, w, h); lastF = f;
    } else if (im) im.onload = () => { lastF = -1; drawJump(); };
  }
  const step = p < 0.38 ? 0 : p < 0.72 ? 1 : 2;
  $$(".jump-txt p").forEach(x => x.classList.toggle("on", +x.dataset.step === step));
  const lit = Math.ceil(p * 9);
  $$(".jump-bar li").forEach((li, i) => li.classList.toggle("on", i < lit));
}
addEventListener("scroll", () => requestAnimationFrame(drawJump), { passive: true });
addEventListener("resize", () => { lastF = -1; drawJump(); });

/* ---------------------------------------------------------------- événement */
function sessArr() {
  const S = Array.isArray(CT.sessions) ? CT.sessions : [];
  return Array.from({ length: 9 }, (_, i) => Object.assign({ n: i + 1, date: "", status: "plan", title: "" }, S.find(s => s.n === i + 1) || {}));
}
function nextSession() { return sessArr().find(s => s.status !== "done"); }
function renderEvent() {
  const T = CT.texts, mp = safeUrl(T.modpack), dc = safeUrl(T.discord);
  const first = sessArr().find(s => s.date);
  const rows = [
    ["Format", "9 sessions de 3 h 30, en deux quarts"],
    ["Premier départ", T.depart ? esc(fmtDate(T.depart)) : first ? esc(fmtDate(first.date)) : '<span class="muted">Date à annoncer</span>'],
    ["Horaires", T.horaires ? esc(T.horaires) : '<span class="muted">À annoncer</span>'],
    ["Joueurs", "300 places, sur candidature"],
    ["Version", "Minecraft Java 1.21.1 · NeoForge · modpack Rebirth"],
    ["Modpack", mp ? `<a href="${esc(mp)}" rel="noopener">Télécharger</a>` : '<span class="muted">Lien donné aux joueurs retenus</span>'],
    ["Serveur", T.serveur ? esc(T.serveur) : '<span class="muted">Communiqué aux joueurs retenus</span>'],
    ["Discord", dc ? `<a href="${esc(dc)}" rel="noopener">Rejoindre le serveur</a>` : '<span class="muted">Lien à venir</span>'],
    ["Candidatures", esc((STATUTS[T.statut] || STATUTS.bientot)[0])],
  ];
  $("#facts").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  const nx = nextSession();
  $("#cal").innerHTML = sessArr().map(s => `<li class="${s.status === "done" ? "done" : nx && nx.n === s.n ? "next" : ""}"><span>Session</span><b>${s.n}</b><span>${s.date ? esc(shortDate(s.date)) : "à annoncer"}</span>${s.status === "done" ? "<small>Jouée</small>" : nx && nx.n === s.n ? "<small>Prochaine</small>" : ""}</li>`).join("");
  $("#groupTbl tbody").innerHTML = GROUPS.map(g => `<tr><td data-l="Groupe">${g.id}</td><td data-l="Places">${g.n}</td><td data-l="Postes">${g.jobs}</td></tr>`).join("");
  const f = $("#footDiscord"); f.hidden = !dc; if (dc) f.href = dc;
}

/* ---------------------------------------------------------------- vaisseau */
let viewer = null, viewerStarted = false;
async function initViewer() {
  if (viewerStarted) return; viewerStarted = true;
  try {
    const { createViewer } = await import("./viewer3d.js");
    viewer = await createViewer($("#viewer3d"), { interactive: true, reduced: RM, view: "profil", fov: 30 });
    $("#viewerLoad").remove(); $("#modelLbl").textContent = viewer.label;
    $("#spinBtn").setAttribute("aria-pressed", String(!RM));
  } catch (e) { $("#viewerLoad").textContent = "La vue 3D n'est pas disponible sur cet appareil."; console.warn(e); }
}
$$(".viewer-tools [data-cam]").forEach(b => b.addEventListener("click", () => { $$(".viewer-tools [data-cam]").forEach(x => x.classList.toggle("on", x === b)); viewer && viewer.setView(b.dataset.cam); }));
$("#spinBtn").addEventListener("click", e => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); viewer && viewer.setSpin(on); });
$("#fsBtn").addEventListener("click", () => { const v = $(".viewer"); (document.fullscreenElement ? document.exitFullscreen() : v.requestFullscreen && v.requestFullscreen()).catch?.(() => {}); });
$("#places").innerHTML = PLACES.map(([t, d]) => `<div><b>${t}</b><span>${d}</span></div>`).join("");

/* ---------------------------------------------------------------- règlement et FAQ */
function renderRules() {
  const R = Array.isArray(CT.rules) ? CT.rules.filter(r => r && (r.t || r.d)) : [];
  $("#rules").innerHTML = R.length ? R.map(r => `<li><b>${esc(r.t)}</b><span>${esc(r.d)}</span></li>`).join("") : '<li class="empty" style="display:block">Le règlement complet sera publié avant l\'ouverture des candidatures.</li>';
}
function renderFaq() {
  $("#faqList").innerHTML = CT.faq.map(f => `<details><summary>${esc(f.q)}</summary><div class="ans">${esc(f.a)}</div></details>`).join("");
}

/* ---------------------------------------------------------------- candidature */
const FORM = [
  { h: "Vous" },
  { k: "Pseudo Minecraft", t: "t", req: 1, pre: "mc", max: 16 },
  { k: "Pseudo Discord", t: "t", req: 1, pre: "dc", max: 40 },
  { k: "Âge", t: "t", req: 1, max: 3, ph: "ex. 19", half: 1 },
  { k: "Sessions auxquelles vous pourrez venir", t: "s", req: 1, half: 1, o: ["Les 9", "7 ou 8", "5 ou 6", "Moins de 5"] },
  { k: "Expérience du roleplay", t: "s", req: 1, half: 1, o: ["Débutant", "Quelques événements", "Confirmé"] },
  { k: "Quart préféré", t: "s", req: 1, half: 1, o: ["Jour", "Nuit", "Peu importe"] },
  { h: "À bord" },
  { k: "Groupe souhaité", t: "g", req: 1 },
  { k: "Poste qui vous tente", t: "t", max: 80, ph: "ex. technicien coque et EVA, enseignant, pilote de navette" },
  { k: "Nom du personnage", t: "t", req: 1, max: 60 },
  { k: "Âge et nation d'origine", t: "t", req: 1, max: 80 },
  { k: "Son histoire en quelques lignes", t: "a", req: 1, max: 700, ph: "Pourquoi il ou elle est à bord, ce qu'il ou elle laisse derrière." },
  { k: "Ce que vous aimeriez vivre pendant l'événement", t: "a", max: 500 },
  { k: "J'ai lu le règlement et j'accepte que ces réponses soient transmises à l'organisation", t: "c", req: 1 },
];
function formHTML() {
  return FORM.map((f, i) => {
    if (f.h) return `<p class="sec">${f.h}</p>`;
    const a = `data-k="${esc(f.k)}" data-t="${f.t}"${f.req ? ' data-req="1"' : ""}${f.pre ? ` data-pre="${f.pre}"` : ""}`;
    if (f.t === "c") return `<label class="check" ${a}><input type="checkbox"><span>${esc(f.k)}</span></label>`;
    if (f.t === "g") return `<fieldset class="field${f.req ? " req" : ""}" ${a} style="border:0;padding:0;margin:0"><span>${esc(f.k)}</span><div class="radios">${GROUPS.map(g => `<label><input type="radio" name="grp" value="${g.id}"><span><img src="assets/tenues/${g.img}.webp" alt="" width="42" height="64"><b>${g.id}</b>${g.n} places</span></label>`).join("")}</div></fieldset>`;
    let c;
    if (f.t === "s") c = `<select><option value="">Choisir</option>${f.o.map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
    else if (f.t === "a") c = `<textarea rows="4" maxlength="${f.max}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}></textarea><span class="cnt">0 / ${f.max}</span>`;
    else c = `<input maxlength="${f.max || 100}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>`;
    return `<label class="field${f.req ? " req" : ""}" ${a}${f.half ? ' data-half="1"' : ""}><span>${esc(f.k)}</span>${c}</label>`;
  }).join("").replace(/(<label class="field[^"]*"[^>]*data-half="1">[\s\S]*?<\/label>)(<label class="field[^"]*"[^>]*data-half="1">[\s\S]*?<\/label>)/g, '<div class="two">$1$2</div>')
    + '<p class="warn">La candidature est définitive : elle ne pourra plus être modifiée.</p><p class="st" role="status"></p><div><button class="btn" type="submit">Envoyer ma candidature</button></div>';
}
function setStep(n) { $$("#stepper li").forEach(li => { const s = +li.dataset.s; li.className = s < n ? "done" : s === n ? "on" : ""; }); }
function renderApply() {
  ["#applyOut", "#applyClosed", "#applyDone", "#applyErr", "#applyForm"].forEach(s => $(s).hidden = true);
  const st = CT.texts.statut;
  if (!ME) { setStep(1); $("#applyOut").hidden = false; return; }
  if (SUB && SUB.submitted) { setStep(3); $("#applyDone").hidden = false; return; }
  if (st !== "ouvertes" && !PREVIEW) {
    setStep(2); $("#applyClosed").hidden = false;
    $("#closedTitle").textContent = st === "bientot" ? "Bientôt ouvertes" : (STATUTS[st] || STATUTS.fermees)[0];
    $("#closedTx").textContent = st === "bientot" ? "Les candidatures ne sont pas encore ouvertes. Vous êtes connecté : revenez ici à l'ouverture." : "Les candidatures sont closes pour cette édition.";
    return;
  }
  if (SUB && SUB.error) { setStep(2); const e = $("#applyErr"); e.hidden = false; $("p", e).textContent = SUB.error; return; }
  setStep(2);
  const f = $("#applyForm");
  if (!f.dataset.built) { f.innerHTML = formHTML(); f.dataset.built = "1"; }
  f.hidden = false;
  $$("[data-pre]", f).forEach(w => { const i = $("input", w); if (i && !i.value) i.value = (w.dataset.pre === "mc" ? ME.minecraft_username : ME.pseudo) || ""; });
}
$("#applyRetry").addEventListener("click", async () => { await loadMe(); renderAuth(); renderApply(); });
$("#applyForm").addEventListener("input", e => { const t = e.target; if (t.tagName === "TEXTAREA") { const c = t.nextElementSibling; if (c) c.textContent = t.value.length + " / " + t.maxLength; } });
$("#applyForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.currentTarget, st = $(".st", f), btn = $("button[type=submit]", f), body = {};
  for (const w of $$("[data-k]", f)) {
    const t = w.dataset.t;
    const v = t === "c" ? ($("input", w).checked ? "Oui" : "") : t === "g" ? (($("input:checked", w) || {}).value || "") : $("input,select,textarea", w).value.trim();
    if (w.dataset.req && !v) { st.textContent = "Champ obligatoire : " + w.dataset.k; w.scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" }); ($("input,select,textarea", w) || w).focus(); return; }
    if (v) body[w.dataset.k] = v;
  }
  btn.disabled = true; st.textContent = "";
  try {
    await api("/submission/" + CONFIG.formType, { method: "POST", body: {} }).catch(x => { if (x.status !== 409) throw x; });
    await api("/forms/" + CONFIG.formType, { method: "POST", body });
    SUB = { submitted: true }; renderAuth(); renderApply(); toast("Candidature envoyée. Bonne chance !");
    scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  } catch (x) {
    btn.disabled = false;
    st.textContent = /webhook/i.test(x.message) ? "Le formulaire n'est pas encore branché côté serveur. Prévenez l'organisation." : x.message;
    if (x.status === 409) { SUB = { submitted: true }; renderApply(); }
  }
});

/* ---------------------------------------------------------------- mon espace */
async function renderAccount() {
  $("#accOut").hidden = !!ME; $("#accIn").hidden = !ME;
  if (!ME) return;
  avatar($("#accAv"), ME); $("#accName").textContent = ME.pseudo || "Passager";
  $("#accMc").textContent = ME.minecraft_username ? "Minecraft : " + ME.minecraft_username : "Compte Minecraft non lié";
  $("#accApply").textContent = SUB && SUB.submitted ? "Envoyée" : CT.texts.statut === "ouvertes" ? "Pas encore envoyée" : "—";
  $("#mcTxt").innerHTML = ME.minecraft_username ? `Lié à <b>${esc(ME.minecraft_username)}</b>. Pour changer de compte, tapez <b>/link</b> sur le serveur et saisissez le nouveau code.` : "Tapez <b>/link</b> sur le serveur, puis saisissez ici le code à 6 chiffres (valable 5 minutes).";
  try { SESS = await api("/me/sessions"); } catch { SESS = null; }
  const cur = SESS && SESS.current_session_id;
  const ua = s => (String(s || "").match(/Firefox|Edg|OPR|Chrome|Safari/) || ["Navigateur"])[0];
  $("#sessList").innerHTML = SESS ? (SESS.sessions || []).filter(x => !x.revoked_at).map(x => `<li><span>${esc(new Date(String(x.created_at).replace(" ", "T") + (/[Z+]/.test(x.created_at) ? "" : "Z")).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }))} · ${esc(ua(x.user_agent))}${x.id === cur ? " <b>(cet appareil)</b>" : ""}</span>${x.id === cur ? "" : `<button class="mini" type="button" data-rv="${esc(x.id)}">Révoquer</button>`}</li>`).join("") : "<li>Sessions indisponibles.</li>";
}
$("#sessList").addEventListener("click", async e => { const id = e.target.dataset && e.target.dataset.rv; if (!id) return; try { await api("/me/sessions/" + encodeURIComponent(id), { method: "DELETE" }); toast("Session révoquée."); renderAccount(); } catch (x) { toast(x.message, true); } });
$("#linkForm").addEventListener("submit", async e => {
  e.preventDefault(); const code = $("#linkCode").value.trim();
  if (!/^\d{6}$/.test(code)) { toast("Le code fait 6 chiffres.", true); return; }
  try { const d = await api("/link/confirm", { method: "POST", body: { code } }); toast("Compte Minecraft lié : " + (d.minecraft_username || "") + "."); $("#linkCode").value = ""; await loadMe(); renderAuth(); renderAccount(); }
  catch (x) { toast(x.message, true); }
});
$("#logout").addEventListener("click", async () => {
  try { if (SESS && SESS.current_session_id && !PREVIEW) await api("/me/sessions/" + encodeURIComponent(SESS.current_session_id), { method: "DELETE" }); } catch {}
  store.set(TK, null); ME = null; ADMIN = false; SUB = null; renderAuth(); toast("Vous êtes déconnecté."); location.hash = "accueil";
});

/* ---------------------------------------------------------------- administration */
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
  ["Cocher les terminaux de la passerelle, déclarer les sections éjectables", "Site et console", "todo", 2], ["Brancher ce site sur ReLink (formulaire, permission, Discord)", "Site et console", "doing", 1],
  ["Coque Meridian v4", "Build", "done", 2], ["Plan d'aménagement intérieur (ponts de 7 blocs)", "Build", "doing", 1],
  ["Métro central et stations des moyeux", "Build", "todo", 2], ["Mess sous le dôme avant", "Build", "todo", 2], ["Passerelle sur deux niveaux et quartiers du capitaine", "Build", "todo", 2],
  ["Atrium jardin sous verrière", "Build", "todo", 2], ["Hangar à vaisseaux et ses trappes", "Build", "todo", 2], ["Baies à drones dans les ailerons", "Build", "todo", 3],
  ["Aligner le dossier d'organisation sur le canon", "Lore", "todo", 2], ["Console : 7 ponts, anneaux Alpha, Bêta, Gamma", "Lore", "todo", 2],
  ["Attribuer les 22 personnages spéciaux", "Event", "todo", 2], ["Fixer la date du premier départ", "Event", "todo", 1], ["Rédiger et publier le règlement", "Event", "todo", 1],
];
let areaF = "Toutes", dragId = null;
async function saveKey(key, val, ok) {
  try { await api("/admin/site/content/" + key, { method: "PUT", body: val }); CT[key] = val; store.set("rb_content_cache", Object.assign(store.get("rb_content_cache", {}) || {}, { [key]: val })); renderAll(); if (ok) toast(ok); return true; }
  catch (x) { toast("Enregistrement refusé : " + x.message, true); return false; }
}
$("#admTabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; $$("#admTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); $$("#admBody [data-p]").forEach(p => p.hidden = p.dataset.p !== b.dataset.t); });
function renderAdmin() {
  $("#admLock").hidden = ADMIN; $("#admBody").hidden = !ADMIN;
  if (!ADMIN) { $("#admLock h2").textContent = ME ? "Accès réservé" : "Connexion requise"; $("#admLock p").textContent = ME ? "Ce compte n'a pas la permission rebirth.edit. Elle se donne dans le panel ReLink." : "Connectez-vous avec un compte de l'organisation."; $("#admLock .btn").hidden = !!ME; return; }
  const T = (CT.dev || []).slice(), live = T.filter(t => t.status !== "drop"), done = live.filter(t => t.status === "done").length, nx = nextSession();
  $("#kpis").innerHTML = `<div><b>${live.length ? Math.round(done * 100 / live.length) : 0} %</b><span>des tâches actives faites</span></div><div><b>${T.filter(t => t.status === "doing").length}</b><span>en cours</span></div><div><b>${T.filter(t => t.status === "test").length}</b><span>à tester en jeu</span></div><div><b>${T.filter(t => t.prio === 1 && !["done", "drop"].includes(t.status)).length}</b><span>urgentes ouvertes</span></div><div><b>${nx ? "Session " + nx.n : "—"}</b><span>${nx && nx.date ? esc(fmtDate(nx.date, false)) : "prochaine session sans date"}</span></div>`;
  $("#prog").innerHTML = AREAS.map(a => { const L = live.filter(t => t.area === a), d = L.filter(t => t.status === "done").length; return `<div class="r"><span>${a}</span><div class="bar"><i style="width:${L.length ? Math.round(d * 100 / L.length) : 0}%"></i></div><span>${d}/${L.length}</span></div>`; }).join("");
  $("#importBacklog").hidden = T.length > 0;
  $("#areaChips").innerHTML = ["Toutes", ...AREAS].map(a => `<button class="chip" type="button" data-a="${a}" aria-pressed="${a === areaF}">${a}</button>`).join("");
  const F = T.filter(t => areaF === "Toutes" || t.area === areaF).sort((a, b) => (a.prio || 2) - (b.prio || 2) || (b.at || 0) - (a.at || 0));
  $("#kb").innerHTML = COLS.map(([k, l]) => { const C = F.filter(t => (t.status || "todo") === k); return `<div class="col" data-col="${k}"><h4><span>${l}</span><span>${C.length}</span></h4>${C.map(t => `<div class="card" draggable="true" data-id="${esc(t.id)}"><div class="m"><span class="tag">${esc(t.area)}</span><span class="p${t.prio || 2}">${t.prio === 1 ? "Urgent" : t.prio === 3 ? "Plus tard" : "Normal"}</span></div><div class="t">${esc(t.title)}</div>${t.note ? `<div class="n">${esc(t.note)}</div>` : ""}<div class="acts"><select data-mv="${esc(t.id)}" aria-label="État">${COLS.map(([k2, l2]) => `<option value="${k2}"${k2 === (t.status || "todo") ? " selected" : ""}>${l2}</option>`).join("")}</select><button class="mini" type="button" data-ed="${esc(t.id)}">Modifier</button></div></div>`).join("")}</div>`; }).join("");
  renderSessEdit(); fillTexts(); renderListEd();
}
function setTask(id, patch) { const L = (CT.dev || []).slice(), i = L.findIndex(t => t.id === id); const t = Object.assign({}, i >= 0 ? L[i] : {}, patch, { id, at: Date.now() }); if (i >= 0) L[i] = t; else L.push(t); return saveKey("dev", L); }
function delTask(id) { return saveKey("dev", (CT.dev || []).filter(t => t.id !== id), "Tâche supprimée."); }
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
  const t = id ? (CT.dev || []).find(x => x.id === id) : { title: "", area: areaF !== "Toutes" ? areaF : "Mod", status: "todo", prio: 2, note: "" };
  if (!t) return;
  const d = document.createElement("div"); d.className = "dlg";
  d.innerHTML = `<form class="form"><h3>${id ? "Modifier la tâche" : "Nouvelle tâche"}</h3><label class="field"><span>Intitulé</span><input name="title" maxlength="140" required></label><div class="two"><label class="field"><span>Chantier</span><select name="area">${AREAS.map(a => `<option>${a}</option>`).join("")}</select></label><label class="field"><span>Priorité</span><select name="prio"><option value="1">Urgent</option><option value="2">Normal</option><option value="3">Plus tard</option></select></label></div><label class="field"><span>État</span><select name="status">${COLS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><label class="field"><span>Notes</span><textarea name="note" maxlength="1500"></textarea></label><div class="acts">${id ? '<button class="btn ghost sm" type="button" data-x="del">Supprimer</button>' : ""}<button class="btn ghost sm" type="button" data-x="no">Annuler</button><button class="btn sm" type="submit">Enregistrer</button></div></form>`;
  const f = $("form", d); f.title.value = t.title || ""; f.area.value = t.area || "Mod"; f.prio.value = String(t.prio || 2); f.status.value = t.status || "todo"; f.note.value = t.note || "";
  const close = () => { d.remove(); removeEventListener("keydown", ek); }, ek = e => { if (e.key === "Escape") close(); };
  addEventListener("keydown", ek);
  d.addEventListener("click", async e => { if (e.target === d) return close(); const x = e.target.closest("[data-x]"); if (!x) return; if (x.dataset.x === "no") close(); if (x.dataset.x === "del") { if (x.dataset.sure) { await delTask(id); close(); renderAdmin(); } else { x.dataset.sure = 1; x.textContent = "Confirmer la suppression"; } } });
  f.addEventListener("submit", async e => { e.preventDefault(); if (!f.title.value.trim()) return; await setTask(id || uid(), { title: f.title.value.trim(), area: f.area.value, prio: +f.prio.value, status: f.status.value, note: f.note.value.trim() }); close(); renderAdmin(); });
  document.body.append(d); f.title.focus();
}
let sessDirty = false;
function renderSessEdit() {
  if (sessDirty) return;
  $("#sedit").innerHTML = sessArr().map(s => `<div class="s" data-n="${s.n}"><b>Session ${s.n}</b><input type="datetime-local" aria-label="Date de la session ${s.n}" value="${esc(s.date)}"><select aria-label="État de la session ${s.n}"><option value="plan"${s.status !== "done" ? " selected" : ""}>À venir</option><option value="done"${s.status === "done" ? " selected" : ""}>Jouée</option></select><input type="text" maxlength="80" placeholder="Note publique (facultatif)" aria-label="Note de la session ${s.n}" value="${esc(s.title)}"></div>`).join("");
}
$("#sedit").addEventListener("input", () => sessDirty = true);
$("#saveSess").addEventListener("click", async () => {
  const L = $$("#sedit .s").map(r => { const i = $$("input", r); return { n: +r.dataset.n, date: i[0].value, status: $("select", r).value, title: i[1].value.trim() }; });
  if (await saveKey("sessions", L, "Sessions enregistrées.")) { sessDirty = false; renderAdmin(); }
});
$("#newsForm").addEventListener("submit", async e => {
  e.preventDefault(); const t = $("#nTitle").value.trim(), b = $("#nBody").value.trim(); if (!t || !b) return;
  if (await saveKey("news", [{ id: uid(), title: t, body: b, at: Date.now() }, ...(CT.news || [])].slice(0, 30), "Annonce publiée.")) { $("#nTitle").value = ""; $("#nBody").value = ""; }
});
$("#newsAdm").addEventListener("click", e => { const b = e.target.closest("[data-delnews]"); if (b) saveKey("news", (CT.news || []).filter(n => n.id !== b.dataset.delnews), "Annonce retirée."); });
let textsDirty = false;
function fillTexts() {
  if (textsDirty) return; const T = CT.texts;
  $("#tStatut").value = T.statut || "bientot"; $("#tDepart").value = T.depart || ""; $("#tHoraires").value = T.horaires || ""; $("#tDiscord").value = T.discord || ""; $("#tModpack").value = T.modpack || ""; $("#tServeur").value = T.serveur || "";
}
$("#textsForm").addEventListener("input", () => textsDirty = true);
$("#textsForm").addEventListener("submit", async e => {
  e.preventDefault();
  for (const id of ["#tDiscord", "#tModpack"]) { const v = $(id).value.trim(); if (v && !safeUrl(v)) { toast("Les liens doivent commencer par https://", true); return; } }
  const v = { statut: $("#tStatut").value, depart: $("#tDepart").value, horaires: $("#tHoraires").value.trim(), discord: $("#tDiscord").value.trim(), modpack: $("#tModpack").value.trim(), serveur: $("#tServeur").value.trim() };
  if (await saveKey("texts", v, "Informations enregistrées.")) textsDirty = false;
});
let edRules = null, edFaq = null;
function renderListEd() {
  if (!edRules) edRules = (CT.rules || []).map(r => ({ ...r }));
  if (!edFaq) edFaq = (CT.faq || []).map(r => ({ ...r }));
  $("#rulesEd").innerHTML = edRules.map((r, i) => `<div class="it" data-i="${i}"><input data-f="t" maxlength="90" placeholder="Titre de la règle" value="${esc(r.t)}"><textarea data-f="d" maxlength="900" placeholder="Détail">${esc(r.d)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("") || '<p class="hint">Aucune règle pour l\'instant.</p>';
  $("#faqEd").innerHTML = edFaq.map((r, i) => `<div class="it" data-i="${i}"><input data-f="q" maxlength="140" placeholder="Question" value="${esc(r.q)}"><textarea data-f="a" maxlength="900" placeholder="Réponse">${esc(r.a)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("");
}
const bindEd = (sel, get) => {
  $(sel).addEventListener("input", e => { const it = e.target.closest(".it"), f = e.target.dataset.f; if (it && f) get()[+it.dataset.i][f] = e.target.value; });
  $(sel).addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { get().splice(+b.dataset.rm, 1); renderListEd(); } });
};
bindEd("#rulesEd", () => edRules); bindEd("#faqEd", () => edFaq);
$("#addRule").addEventListener("click", () => { edRules.push({ t: "", d: "" }); renderListEd(); $("#rulesEd .it:last-child input").focus(); });
$("#addFaq").addEventListener("click", () => { edFaq.push({ q: "", a: "" }); renderListEd(); $("#faqEd .it:last-child input").focus(); });
$("#saveRules").addEventListener("click", () => saveKey("rules", edRules.filter(r => r.t || r.d), "Règlement enregistré."));
$("#saveFaq").addEventListener("click", () => saveKey("faq", edFaq.filter(r => r.q && r.a), "Questions enregistrées."));

/* ---------------------------------------------------------------- démarrage */
function renderAll() {
  renderStatus(); renderNews(); renderEvent(); renderRules(); renderFaq();
  if (current === "candidater") renderApply();
  if (current === "admin") renderAdmin();
}
renderGroups(); renderAll();
async function boot() {
  await oauthCallback();
  route();
  await Promise.all([loadContent(), loadMe()]);
  renderAuth(); renderAll();
  if (current) enter(current);
}
boot();

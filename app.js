/* Rebirth Project · site d'Alterra pour le programme Meridian III
   Comptes, candidatures et contenu : Worker ReLink (le même que l'Emeraldian Express et ReLaunch). */
const CONFIG = {
  api: "https://relink-auth.refugeemeraudien-direction.workers.dev",
  discordClientId: "1333801116692910172",
  formType: "rebirth",
  forms: { aide: "rebirth-aide", partner: "rebirth-partenaire" },   // types de formulaire ReLink (un webhook Discord chacun)
  scope: "rebirth",
  editPerm: "rebirth.edit",
  liveHosts: /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/,   // ailleurs, le site passe en mode aperçu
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
const fmtDate = (iso, time = true) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return ""; const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); return time && String(iso).length > 10 ? s + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ") : s; };
const shortDate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }); };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const plain = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "<");

const PREVIEW = new URLSearchParams(location.search).has("apercu") || !CONFIG.liveHosts.test(location.hostname);
if (PREVIEW) $("#apercu").hidden = false;

/* ================================================================ contenu par défaut */
const CATS = [
  { id: "Équipage", img: "officier", d: "Fait voler le vaisseau : passerelle, ingénierie, sécurité, médecine.",
    t: [["officier", "Officier"], ["pilote", "Pilote"], ["ingenieur", "Ingénieur"], ["technicien", "Technicien"], ["communications", "Communications"], ["securite", "Sécurité"], ["medecin_bord", "Médecin de bord"], ["scientifique", "Scientifique"]] },
  { id: "Armée", img: "armee", d: "Garde le vaisseau et ses passagers, à bord comme au sol.", t: [["armee", "Soldat"], ["armee_officier", "Officier"]] },
  { id: "Travailleurs", img: "mineur", d: "Font tourner la machine : mines, serres, cuisines, soins, entretien.",
    t: [["mineur", "Mineur"], ["raffineur", "Raffineur"], ["constructeur", "Constructeur"], ["agronome", "Agronome"], ["cuisinier", "Cuisine"], ["infirmier", "Infirmier"], ["pompier", "Pompier"], ["entretien", "Entretien"]] },
  { id: "Colons", img: "colon", d: "Ceux qui bâtiront le nouveau monde, et décideront de ce qu'il sera.", t: [["colon", "Colon"]] },
];
const DEF = {
  texts: { statut: "bientot", depart: "", horaires: "", discord: "", modpack: "", serveur: "", minuit: "on", apropos: "",
    minuitMsg: "Ils vous vendent une nouvelle Terre.\nLisez ce qu'ils n'écrivent pas en gros.\n\nM." },
  rules: [
    { t: "Respect", d: "Aucun propos haineux, harcèlement ou discrimination, en jeu comme sur Discord." },
    { t: "Roleplay", d: "Pendant les sessions, restez dans votre personnage. Le hors-roleplay passe par les canaux prévus." },
    { t: "Métagaming", d: "N'utilisez pas en jeu ce que votre personnage ne peut pas savoir : streams, Discord, discussions hors jeu." },
    { t: "Violence", d: "Pas d'agression ni de meurtre sans raison roleplay construite. Une action grave se joue avec les autres, elle ne se décide pas seul." },
    { t: "Triche", d: "Seul le modpack officiel est autorisé. Aucun client, mod ou outil supplémentaire donnant un avantage." },
    { t: "Absences", d: "Prévenez l'organisation si vous manquez une session : votre personnage sera géré en conséquence." },
    { t: "Organisation", d: "Les décisions de l'organisation sont définitives. En cas de souci, écrivez au staff sur Discord plutôt que de régler ça en jeu." },
  ],
  faq: [
    { q: "C'est vraiment gratuit ?", a: "Oui. Rebirth Project est entièrement gratuit, sans pack ni contrepartie. Il suffit d'être retenu après candidature." },
    { q: "Comment obtenir une place ?", a: "Lisez le règlement, puis candidatez sur ce site avec votre compte Discord. L'organisation lit chaque dossier et vous répond sur Discord." },
    { q: "Puis-je choisir mon rôle ?", a: "Pas directement : votre affectation découle de votre personnage. Les postes essentiels de l'équipage et des travailleurs sont attribués avec vous, et les personnages les plus solides et cohérents pourront rejoindre l'équipage." },
    { q: "Faut-il connaître l'histoire ?", a: "Non. Vous découvrirez l'univers en jeu, comme votre personnage. Et vos théories seront les bienvenues." },
    { q: "Combien de temps dure l'événement ?", a: "9 sessions de 3 h 30, plus une pré-session réservée à l'équipage. Les dates sont sur la page « Le voyage »." },
    { q: "De quoi ai-je besoin pour jouer ?", a: "Minecraft Java 1.21.1 et le modpack Rebirth (NeoForge), donné aux joueurs retenus. Un micro est recommandé." },
    { q: "Je débute en roleplay, puis-je candidater ?", a: "Bien sûr. On cherche des personnages sincères et cohérents, pas des experts. Faites simple." },
    { q: "Comment lier mon compte Minecraft ?", a: "Sur le serveur, tapez /link, puis saisissez le code à 6 chiffres dans « Mon espace »." },
  ],
  news: [], sessions: [], dev: [],
  media: { trailers: [], lives: [], shots: [] },
  team: { staff: [], partners: [], credits: [] },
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
  catch { clearTimeout(tm); const e = new Error("Liaison impossible avec le serveur. Réessayez dans un instant."); e.net = true; throw e; }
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
  const P = store.get("rb_apercu", { content: {}, sent: {}, mc: null }), save = () => store.set("rb_apercu", P), m = o.method || "GET";
  if (path === "/me") return Promise.resolve({ id: "apercu", pseudo: "Passager d'essai", avatar_url: "", minecraft_username: P.mc });
  if (path.startsWith("/me/permissions")) return Promise.resolve({ permissions: [CONFIG.editPerm] });
  if (path === "/me/sessions") return Promise.resolve({ current_session_id: "a", sessions: [{ id: "a", created_at: new Date().toISOString(), user_agent: navigator.userAgent }] });
  if (path === "/site/content") return Promise.resolve({ data: P.content });
  if (path.startsWith("/admin/site/content/")) { P.content[path.split("/").pop()] = o.body; save(); return Promise.resolve({ ok: true }); }
  const type = path.split("/").pop(); P.sent = P.sent || {};
  if (path.startsWith("/submission/")) return Promise.resolve(m === "POST" ? { ok: true } : { submitted: !!P.sent[type] });
  if (path.startsWith("/forms/")) { if (type !== CONFIG.forms.aide) P.sent[type] = true; save(); return Promise.resolve({ ok: true }); }
  if (path === "/link/confirm") { P.mc = "Joueur_" + o.body.code.slice(0, 3); save(); return Promise.resolve({ minecraft_username: P.mc }); }
  return Promise.resolve({});
}

/* ================================================================ identification */
let ME = null, ADMIN = false, SUB = null, SESS = null;
// Discord renvoie sur /callback/ (adresse déclarée dans l'application Discord), qui renvoie au site
const REDIRECT = () => location.origin + location.pathname.replace(/[^/]*$/, "").replace(/callback\/$/, "") + "callback/";
function login(ret) {
  if (PREVIEW) { store.set(TK, "apercu"); refreshMe(); return; }
  const s = crypto.randomUUID(); ss.set("rb_state", s); ss.set("rb_ret", ret || "compte");
  location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: CONFIG.discordClientId, response_type: "code", redirect_uri: REDIRECT(), scope: "identify email", state: s });
}
async function oauthCallback() {
  const q = new URLSearchParams(location.search), code = q.get("code");
  if (!code && !q.get("error")) return;
  const ok = q.get("state") && q.get("state") === ss.get("rb_state"); ss.set("rb_state", null);
  const ret = ss.get("rb_ret") || "compte"; ss.set("rb_ret", null);
  history.replaceState(null, "", location.pathname + "#" + ret);
  if (!code || !ok) { toast("Connexion annulée.", true); return; }
  try { const d = await api("/auth/discord", { method: "POST", body: { code, redirect_uri: REDIRECT() }, auth: false }); store.set(TK, d.access_token); toast("Bienvenue à bord, " + (d.pseudo || "passager") + "."); }
  catch (e) { toast(e.message, true); }
}
async function loadMe() {
  ME = null; ADMIN = false; SUB = null;
  if (!token()) return;
  try { ME = await api("/me"); } catch { ME = null; return; }
  try { const p = await api("/me/permissions?scope=" + CONFIG.scope, { keep: true }); const L = p.permissions || []; ADMIN = L.includes(CONFIG.editPerm) || L.includes("admin.access"); } catch {}
  try { SUB = await api("/submission/" + CONFIG.formType, { keep: true }); } catch (e) { SUB = { error: e.message }; }
}
async function refreshMe() { await loadMe(); renderAuth(); renderVoyage(); if (current) enter(current); }
document.addEventListener("click", e => { const b = e.target.closest("[data-login]"); if (b) login(b.dataset.login); });
const dossierNo = () => "E-M-03/P-" + String(hash(ME ? (ME.discord_id || ME.id || ME.pseudo) : (store.get("rb_pass_name", "") || "x")) % 9000 + 1000);
const sent = () => !!(SUB && SUB.submitted);
function renderAuth() {
  $("#acct").classList.toggle("in", !!ME);
  $("#acctAv").style.backgroundImage = ME && safeUrl(ME.avatar_url) ? `url("${ME.avatar_url}")` : "";
  $("#acctTx").textContent = ME ? (ME.pseudo || "Mon espace") : "Mon espace";
  $$("[data-cta]").forEach(b => { b.textContent = sent() ? "Ma candidature" : "Candidater"; b.href = sent() ? "#compte" : "#candidater"; });
  $("#navAdm").hidden = !ADMIN;
}

/* ================================================================ contenu */
async function loadContent() {
  if (!PREVIEW) { const c = store.get("rb_content_cache", null); if (c) applyContent(c); }
  try { const r = await api("/site/content", { auth: false }); const d = (r && r.data) || {}; if (!PREVIEW) store.set("rb_content_cache", d); applyContent(d); } catch {}
}
function applyContent(d) {
  CT = structuredClone(DEF);
  for (const k of Object.keys(DEF)) if (d && d[k] != null) CT[k] = (k === "texts" || k === "media" || k === "team") ? Object.assign({}, DEF[k], d[k]) : d[k];
  if (!Array.isArray(CT.faq) || !CT.faq.length) CT.faq = DEF.faq;
  if (!Array.isArray(CT.rules) || !CT.rules.length) CT.rules = DEF.rules;
  renderAll();
}
const discordUrl = () => safeUrl(CT.texts.discord);

/* ================================================================ navigation */
const VIEWS = ["accueil", "meridian", "voyage", "infos", "medias", "questions", "aide", "apropos", "reglement", "candidater", "compte", "intranet", "mentions"];
const ALIAS = { programme: "accueil", embarquement: "candidater", conditions: "reglement", dossier: "compte", traversee: "voyage", service: "questions", assistance: "aide", partenaires: "apropos" };
let current = null;
function route() {
  let h = decodeURIComponent(location.hash.slice(1)) || "accueil"; h = ALIAS[h] || h;
  let v = h, anchor = null;
  if (!VIEWS.includes(h)) { const el = document.getElementById(h), sec = el && el.closest(".view"); if (sec) { v = sec.id.slice(2); anchor = el; } else v = "accueil"; }
  closeMenu();
  const go = same => { if (anchor) anchor.scrollIntoView({ behavior: RM || !same ? "auto" : "smooth" }); else scrollTo({ top: 0, behavior: "instant" }); onScroll(); };
  if (v === current) { go(true); return; }
  const swap = () => {
    $$(".view").forEach(s => s.hidden = s.id !== "v-" + v);
    current = v; document.body.dataset.view = v;
    document.title = v === "accueil" ? "Alterra · Programme Meridian III · Destination Alpha du Centaure" : $("#v-" + v).dataset.title + " · Alterra";
    $$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === v));
    enter(v); go(false);
  };
  if (document.startViewTransition && !RM && current) document.startViewTransition(swap); else swap();
}
function onScroll() { $("#top").classList.toggle("solid", scrollY > 20 || (current !== "accueil" && current !== "meridian")); }
addEventListener("scroll", onScroll, { passive: true });
addEventListener("hashchange", route);
function closeMenu() { $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false"); }
$("#burger").addEventListener("click", () => { const o = !$("#nav").classList.contains("open"); $("#nav").classList.toggle("open", o); $("#burger").setAttribute("aria-expanded", String(o)); });
// un lien vers une ancre déjà dans l'adresse (#carte) doit quand même y mener
document.addEventListener("click", e => { const a = e.target.closest("a[href^='#']"); if (a && location.hash === a.getAttribute("href")) { e.preventDefault(); route(); } });
function enter(v) {
  if (v === "accueil") initHero();
  if (v === "meridian") initViewer();
  if (v === "candidater") renderApply();
  if (v === "compte") renderCompte();
  if (v === "intranet") renderAdmin();
  if (v === "reglement") renderSign();
  if (v === "aide") renderAide();
  if (v === "apropos") renderPartner();
}

/* ================================================================ annonce, départ, compte à rebours */
const STATUTS = {
  bientot: { board: "Embarquement bientôt ouvert", ann: "Les candidatures ouvrent bientôt. Préparez votre personnage dès maintenant.", link: ["#carte", "Créer ma carte d'embarquement"] },
  ouvertes: { board: "Embarquement ouvert", ann: "Les candidatures sont ouvertes : 300 places à bord du Meridian III.", link: ["#candidater", "Candidater"] },
  fermees: { board: "Embarquement clos", ann: "Les candidatures sont closes. Merci à tous les passagers.", link: ["#medias", "Suivre le voyage"] },
  complet: { board: "Complet", ann: "Le Meridian III affiche complet. Merci à tous les passagers.", link: ["#medias", "Suivre le voyage"] },
};
const statut = () => STATUTS[CT.texts.statut] ? CT.texts.statut : "bientot";
function renderAnnonce() {
  const S = STATUTS[statut()];
  $("#annTx").textContent = S.ann; $("#annLink").href = S.link[0]; $("#annLink").textContent = S.link[1];
  $("#annonce").classList.toggle("open", statut() === "ouvertes");
  $("#boardStatus").textContent = S.board;
}
function sessArr() { const S = Array.isArray(CT.sessions) ? CT.sessions : []; return Array.from({ length: 10 }, (_, n) => Object.assign({ n, date: "", status: "plan", title: "" }, S.find(s => s.n === n) || {})); }
const nextSession = () => sessArr().find(s => s.status !== "done" && s.n > 0);
function launchTarget() {
  const now = Date.now(); let iso = CT.texts.depart;
  if (!iso || new Date(iso) < now) { const nx = sessArr().find(s => s.n > 0 && s.status !== "done" && s.date && new Date(s.date) > now); iso = nx ? nx.date : ""; }
  const t = iso ? new Date(iso) : null; return t && !isNaN(t) ? t : null;
}
function launchLabel() { const t = launchTarget(); if (!t) return "date à annoncer"; return "J-" + Math.ceil((t - Date.now()) / 864e5) + " · " + shortDate(t.toISOString()); }
let flipTimer = null, flipPrev = "";
const unit = (v, l) => `<div class="u"><div class="ds">${[...v].map(c => `<span class="d">${c}</span>`).join("")}</div><small>${l}</small></div>`;
const sep = () => '<span class="sep">:</span>';
function renderFlip() {
  clearInterval(flipTimer); flipPrev = "";
  const t = launchTarget(), box = $("#flip"), L = ["Jours", "Heures", "Min", "Sec"];
  if (!t) { box.innerHTML = L.map((l, i) => unit(i ? "--" : "---", l)).join(sep()); $("#flipSub").textContent = "Date de départ communiquée prochainement"; return; }
  $("#flipSub").textContent = "Départ le " + fmtDate(t.toISOString());
  const tick = () => {
    let ms = Math.max(0, t - Date.now());
    const d = Math.floor(ms / 864e5); ms %= 864e5; const h = Math.floor(ms / 36e5); ms %= 36e5; const m = Math.floor(ms / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    const vals = [String(d).padStart(3, "0"), String(h).padStart(2, "0"), String(m).padStart(2, "0"), String(s).padStart(2, "0")];
    if (!flipPrev) box.innerHTML = vals.map((v, i) => unit(v, L[i])).join(sep());
    else { const ds = $$(".d", box); [...vals.join("")].forEach((ch, i) => { const el = ds[i]; if (el && el.textContent !== ch) { el.classList.remove("f"); void el.offsetWidth; el.classList.add("f"); setTimeout(() => el.textContent = ch, 200); } }); }
    flipPrev = vals.join("|");
  };
  tick(); flipTimer = setInterval(tick, 1000);
}

/* ================================================================ accueil */
let heroDone = false;
async function initHero() {
  if (heroDone) return; heroDone = true;
  try { const { createViewer } = await import("./viewer3d.js"); await createViewer($("#heroShip"), { reduced: RM, view: "trois", fov: 22, baseYaw: -0.35, scrollEl: $("#hero") }); }
  catch (e) { console.warn("3D indisponible :", e); }
}
const SHOTCAP = { alertes: "Quand une alerte tombe, c'est à vous d'agir.", carte: "La route vers Alpha du Centaure, suivie depuis la passerelle.", manuel: "Chaque système a sa procédure. Encore faut-il la suivre." };
$$(".console-tabs button").forEach(b => b.addEventListener("click", () => {
  $$(".console-tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  const img = $("#shot"); img.style.opacity = 0;
  setTimeout(() => { img.onload = () => img.style.opacity = 1; img.src = "assets/console/" + b.dataset.shot + ".webp"; img.alt = "Console de bord A.T.L.A.S. : " + b.textContent.toLowerCase(); $("#shotCap").textContent = SHOTCAP[b.dataset.shot]; }, 160);
}));
$("#cats").innerHTML = CATS.map(c => `<article class="cat">
  <div class="cat-fig"><img src="assets/tenues/${c.img}.webp" alt="Tenue ${esc(c.t[0][1])}" width="130" height="200" loading="lazy"></div>
  <h3>${c.id}</h3><p>${c.d}</p>
  <div class="cat-role">${esc(c.t[0][1])}</div>
  ${c.t.length > 1 ? `<div class="cat-th" role="group" aria-label="Tenues ${c.id}">${c.t.map((t, i) => `<button type="button" aria-pressed="${i === 0}" data-t="${t[0]}" data-l="${esc(t[1])}" title="${esc(t[1])}"><img src="assets/tenues/${t[0]}.webp" alt="${esc(t[1])}" width="24" height="36" loading="lazy"></button>`).join("")}</div>` : ""}
</article>`).join("");
$("#cats").addEventListener("click", e => {
  const b = e.target.closest(".cat-th button"); if (!b) return;
  const card = b.closest(".cat"), img = $(".cat-fig img", card);
  $$(".cat-th button", card).forEach(x => x.setAttribute("aria-pressed", x === b)); $(".cat-role", card).textContent = b.dataset.l;
  img.classList.add("swap"); setTimeout(() => { img.src = "assets/tenues/" + b.dataset.t + ".webp"; img.alt = "Tenue " + b.dataset.l; img.classList.remove("swap"); }, 200);
});
/* le saut : images réelles du saut hyperespace du mod */
const FRAMES = 50, frames = []; let jumpReady = false, lastF = -1;
const jumpCv = $("#jumpCv"), jcx = jumpCv.getContext("2d");
function drawJump() {
  if (current !== "accueil") return;
  const box = $("#jump"), r = box.getBoundingClientRect(), total = r.height - innerHeight;
  if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return;
  if (!jumpReady) { jumpReady = true; for (let i = 0; i < FRAMES; i++) { const im = new Image(); im.decoding = "async"; im.src = `assets/saut/${String(i).padStart(2, "0")}.webp`; frames.push(im); } }
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total))), f = Math.min(FRAMES - 1, Math.floor(p * FRAMES));
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(jumpCv.clientWidth * dpr), H = Math.round(jumpCv.clientHeight * dpr);
  if (jumpCv.width !== W || jumpCv.height !== H) { jumpCv.width = W; jumpCv.height = H; lastF = -1; }
  if (f !== lastF) { const im = frames[f]; if (im && im.complete && im.naturalWidth) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; jcx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); lastF = f; } else if (im) im.onload = () => { lastF = -1; drawJump(); }; }
  const step = p < .36 ? 0 : p < .7 ? 1 : 2;
  $$(".jump-txt p").forEach(x => x.classList.toggle("on", +x.dataset.step === step));
}
addEventListener("scroll", () => requestAnimationFrame(drawJump), { passive: true });
addEventListener("resize", () => { lastF = -1; drawJump(); });

/* ================================================================ carte d'embarquement (canvas, téléchargeable) */
const passCv = $("#passCv"), pcx = passCv.getContext("2d");
const patch = new Image(); patch.src = "assets/patch-meridian.webp"; patch.onload = () => drawPass();
async function loadFonts() { try { await Promise.all(['700 60px "Saira Semi Expanded"', '600 20px "Saira Semi Expanded"', '500 20px "IBM Plex Mono"', '400 20px "IBM Plex Sans"', '400 60px "Mrs Saint Delafield"'].map(f => document.fonts.load(f))); } catch {} drawPass(); }
function passName() { return ($("#passName").value.trim() || store.get("rb_pass_name", "") || "Votre nom ici").slice(0, 32); }
function drawPass() {
  const c = pcx, W = 1600, H = 640, X = 1170, name = passName(), no = "P-" + String(hash(name) % 9000 + 1000);
  const fd = '"Saira Semi Expanded", sans-serif', fm = '"IBM Plex Mono", monospace', ink = "#14203a", sand = "#ddb06d", bronze = "#8f5f1c";
  const sp = v => { if ("letterSpacing" in c) c.letterSpacing = v; };
  c.clearRect(0, 0, W, H);
  // papier, bandeau, talon
  c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 36); c.clip();
  c.fillStyle = "#f3ede1"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#070e1f"; c.fillRect(0, 0, W, 118);
  c.fillStyle = sand; c.fillRect(0, 118, W, 8);
  c.fillStyle = "#e9e1d1"; c.fillRect(X, 126, W - X, H - 126);
  c.restore();
  // encoches et perforation
  c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(X, 0, 26, 0, Math.PI * 2); c.moveTo(X + 26, H); c.arc(X, H, 26, 0, Math.PI * 2); c.fill(); c.restore();
  c.strokeStyle = "rgba(20,32,58,.35)"; c.setLineDash([10, 10]); c.lineWidth = 3; c.beginPath(); c.moveTo(X, 140); c.lineTo(X, H - 40); c.stroke(); c.setLineDash([]);
  // en-tête
  c.strokeStyle = "#f1eadb"; c.lineWidth = 9; c.lineJoin = "miter"; c.beginPath(); c.moveTo(64, 92); c.lineTo(98, 30); c.lineTo(132, 92); c.stroke();
  c.strokeStyle = sand; c.lineWidth = 7; c.beginPath(); c.moveTo(76, 72); c.lineTo(120, 72); c.stroke();
  c.textBaseline = "alphabetic"; c.textAlign = "left";
  c.fillStyle = "#f1eadb"; c.font = `700 40px ${fd}`; sp("8px"); c.fillText("ALTERRA", 156, 78);
  c.fillStyle = sand; c.font = `600 22px ${fd}`; sp("5px"); c.textAlign = "right"; c.fillText("CARTE D'EMBARQUEMENT", X - 50, 72); c.fillText("MERIDIAN III", W - 50, 72); c.textAlign = "left"; sp("0px");
  const lbl = (t, x, y) => { c.fillStyle = bronze; c.font = `500 19px ${fm}`; sp("3px"); c.fillText(t, x, y); sp("0px"); };
  // passager
  lbl("PASSAGER", 64, 186);
  c.fillStyle = ink; c.font = `700 ${name.length > 20 ? 46 : 60}px ${fd}`; c.fillText(name.toUpperCase(), 64, 252, X - 120);
  // trajet
  lbl("DE", 64, 326); lbl("VERS", 640, 326);
  c.fillStyle = ink; c.font = `700 96px ${fd}`; c.fillText("SEL", 64, 414); c.fillText("ACE", 640, 414);
  c.fillStyle = "#4a5468"; c.font = `400 22px "IBM Plex Sans", sans-serif`; c.fillText("Station Selene · orbite lunaire", 64, 452); c.fillText("Alpha du Centaure", 640, 452);
  c.strokeStyle = sand; c.lineWidth = 4; c.setLineDash([2, 12]); c.lineCap = "round"; c.beginPath(); c.moveTo(310, 380); c.lineTo(588, 380); c.stroke(); c.setLineDash([]); c.lineCap = "butt";
  c.fillStyle = sand; c.beginPath(); c.moveTo(610, 380); c.lineTo(588, 367); c.lineTo(588, 393); c.fill();
  // champs
  const t = launchTarget(), fields = [["VAISSEAU", "Meridian III"], ["MISSION", "E-M-03"], ["AFFECTATION", "À déterminer"], ["DÉPART", t ? shortDate(t.toISOString()) : "À annoncer"]];
  c.strokeStyle = "rgba(20,32,58,.18)"; c.lineWidth = 2; c.beginPath(); c.moveTo(64, 496); c.lineTo(X - 50, 496); c.stroke();
  fields.forEach(([k, v], i) => { const x = 64 + i * 262; lbl(k, x, 542); c.fillStyle = ink; c.font = `600 28px ${fd}`; c.fillText(v, x, 584, 240); });
  // talon
  const sx = X + 48;
  if (patch.complete && patch.naturalWidth) { const pw = 140; c.drawImage(patch, sx, 160, pw, pw * patch.naturalHeight / patch.naturalWidth); }
  lbl("DOSSIER", sx + 168, 186); c.fillStyle = ink; c.font = `600 30px ${fm}`; c.fillText(no, sx + 168, 226);
  lbl("CLASSE", sx + 168, 268); c.fillStyle = ink; c.font = `600 26px ${fd}`; c.fillText("Passager", sx + 168, 304);
  let r = hash(name + "meridian"), x = sx; const bw = W - 48 - sx;
  c.fillStyle = ink;
  while (x < sx + bw - 6) { r = Math.imul(r ^ (r >>> 15), 2246822507) >>> 0; const w = 2 + (r % 5); if ((r >>> 8) % 3) c.fillRect(x, 360, Math.min(w, sx + bw - x), 150); x += w + 2 + ((r >>> 4) % 4); }
  c.fillStyle = "#4a5468"; c.font = `500 16px ${fm}`; c.fillText((plain(name).slice(0, 16) + "<<" + no.replace("-", "")), sx, 540, bw);
  c.fillStyle = bronze; c.font = `400 44px "Mrs Saint Delafield", cursive`; c.fillText("Ad novas terras", sx, 606, bw);
}
$("#passName").value = store.get("rb_pass_name", "");
$("#passName").addEventListener("input", () => { store.set("rb_pass_name", $("#passName").value.trim()); drawPass(); });
const passBlob = () => new Promise(res => passCv.toBlob(res, "image/png"));
const passFile = () => "carte-embarquement-" + (plain(passName()).toLowerCase().replace(/</g, "-").replace(/^-+|-+$/g, "") || "meridian") + ".png";
$("#passDl").addEventListener("click", async () => {
  if (!$("#passName").value.trim()) { $("#passName").focus(); toast("Donnez d'abord un nom à votre personnage."); return; }
  const b = await passBlob(), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = passFile(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  toast("Carte téléchargée. Partagez-la, puis validez-la en candidatant.");
});
if (navigator.canShare) $("#passShare").hidden = false;
$("#passShare").addEventListener("click", async () => {
  try {
    const f = new File([await passBlob()], passFile(), { type: "image/png" }), text = "J'embarque à bord du Meridian III. Destination : Alpha du Centaure. Rebirth Project : " + location.origin + location.pathname;
    if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text }); else await navigator.share({ text });
  } catch {}
});
$("#passGo").addEventListener("click", () => { const n = $("#passName").value.trim(); if (n && !WZ["Nom du personnage"]) { WZ["Nom du personnage"] = n; saveDraft(); } });

/* ================================================================ le vaisseau en 3D */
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

/* ================================================================ le voyage */
function renderVoyage() {
  const S = sessArr(), nx = nextSession(), at = sent() ? 1 : 0;
  const P = [
    ["Candidature", "Vous déposez votre dossier sur ce site.", "Connexion avec Discord"],
    ["Examen", "L'organisation lit chaque dossier, un par un.", ""],
    ["Affectation", "Vous recevez votre poste à bord, sur Discord.", ""],
    ["Embarquement", "Station Selene, en orbite lunaire.", S[0].date ? "Équipage : " + shortDate(S[0].date) : "Pré-session pour l'équipage"],
    ["Alpha du Centaure", "Destination du Meridian III.", ""],
  ];
  $("#path").innerHTML = P.map(([b, s, sm], i) => `<li class="${i === 4 ? "dest" : i === at ? "you" : ""}"><span class="pd">${i === 4 ? "α" : i + 1}</span><b>${b}</b><span>${s}</span>${sm ? `<small>${esc(sm)}</small>` : ""}${i === at ? "<small>Vous êtes ici</small>" : ""}</li>`).join("");
  const hour = d => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ");
  $("#sched").innerHTML = S.map(s => {
    const isNext = nx && nx.n === s.n && s.n > 0, cls = ["ses", s.n === 0 ? "crew" : "", s.status === "done" ? "done" : "", isNext ? "next" : ""].join(" ");
    const tag = s.status === "done" ? "Jouée" : s.n === 0 ? "Équipage" : isNext ? "Prochaine" : "";
    const when = (s.date && s.date.length > 10 ? hour(s.date) + " · 3 h 30" : s.n === 0 ? "Réservée à l'équipage" : "3 h 30") + (s.title ? " · " + s.title : "");
    return `<div class="${cls}"><span class="lbl">${s.n === 0 ? "Pré-session" : "Session " + s.n}</span><b>${s.date ? esc(fmtDate(s.date, false).replace(/^./, c => c.toUpperCase())) : "Date à annoncer"}</b><span class="when">${esc(when)}</span>${tag ? `<span class="tag2">${tag}</span>` : ""}</div>`;
  }).join("");
}

/* ================================================================ infos pratiques */
function renderInfos() {
  const T = CT.texts, mp = safeUrl(T.modpack), dc = discordUrl(), first = launchTarget(), m = s => `<span class="muted">${s}</span>`;
  const F = [
    ["Prix", "100 % gratuit<small>Aucun pack, aucune contrepartie.</small>", 1],
    ["Places", "300 joueurs<small>Sur candidature, une par personne.</small>"],
    ["Format", "9 sessions de 3 h 30<small>Plus une pré-session pour l'équipage.</small>"],
    ["Premier départ", first ? esc(fmtDate(first.toISOString())) : m("À annoncer")],
    ["Horaires", T.horaires ? esc(T.horaires) : m("À annoncer")],
    ["Version", "Minecraft Java 1.21.1<small>NeoForge, modpack Rebirth.</small>"],
    ["Modpack", mp ? `<a href="${esc(mp)}" rel="noopener">Télécharger</a>` : m("Donné aux joueurs retenus")],
    ["Serveur", T.serveur ? esc(T.serveur) : m("Communiqué aux joueurs retenus")],
    ["Candidatures", esc(STATUTS[statut()].board)],
    ["Discord", dc ? `<a href="${esc(dc)}" rel="noopener">Rejoindre</a>` : m("Lien à venir")],
  ];
  $("#facts").innerHTML = F.map(([k, v, hl]) => `<dl class="fact${hl ? " hl" : ""}"><dt>${k}</dt><dd>${v}</dd></dl>`).join("");
  for (const id of ["#infoDiscord", "#partDiscord", "#doneDiscord"]) { const a = $(id); a.hidden = !dc; if (dc) a.href = dc; }
}

/* ================================================================ médias */
const ytId = u => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
const newsRow = (n, adm) => `<article><time>${esc(shortDate(new Date(n.at).toISOString()).replace(/\d{4}$/, "2851"))}</time><div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>${adm ? `<button class="mini" type="button" data-delnews="${esc(n.id)}">Retirer</button>` : ""}</div></article>`;
const videoHTML = v => { const id = ytId(v.u); return `<div class="video">${id ? `<div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(v.t)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>` : `<a class="btn line" href="${esc(safeUrl(v.u))}" rel="noopener">Voir la vidéo</a>`}<b>${esc(v.t)}</b></div>`; };
const emptyM = t => `<p class="empty-m">${t}</p>`;
const host = u => { try { return new URL(u).hostname.replace("www.", ""); } catch { return ""; } };
function renderMedia() {
  const M = CT.media || {}, T = (M.trailers || []).filter(v => safeUrl(v.u)), L = (M.lives || []).filter(v => safeUrl(v.u)), S = (M.shots || []).filter(v => safeUrl(v.u));
  const N = (CT.news || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  $("#videos").innerHTML = T.map(videoHTML).join("") || emptyM("La bande-annonce arrive bientôt. Restez à l'écoute.");
  $("#news").innerHTML = N.map(n => newsRow(n)).join("") || emptyM("Aucun communiqué pour l'instant.");
  $("#newsAdm").innerHTML = N.map(n => newsRow(n, 1)).join("") || '<p class="hint">Aucun communiqué publié.</p>';
  $("#lives").innerHTML = L.map(v => `<a class="live" href="${esc(v.u)}" rel="noopener"><i></i><span><b>${esc(v.t)}</b><small>${esc(host(v.u))}</small></span></a>`).join("") || emptyM("Les joueurs qui diffusent le voyage apparaîtront ici pendant l'événement.");
  $("#shots").innerHTML = S.map(v => `<button type="button" data-zoom="${esc(v.u)}" aria-label="Agrandir : ${esc(v.t || "capture")}"><img src="${esc(v.u)}" alt="${esc(v.t)}" loading="lazy"></button>`).join("") || emptyM("Les premières images du Meridian III arrivent bientôt.");
  const hm = (T[0] ? videoHTML(T[0]) : "") + (N.length ? `<div class="news">${N.slice(0, 2).map(n => newsRow(n)).join("")}</div>` : "");
  $("#homeMedia").hidden = !hm; $("#homeMediaIn").innerHTML = hm;
}
document.addEventListener("click", e => { const z = e.target.closest("[data-zoom]"); if (z) { const lb = $("#lightbox"); $("img", lb).src = z.dataset.zoom; $("img", lb).alt = $("img", z).alt; lb.hidden = false; } });
$("#lightbox").addEventListener("click", () => $("#lightbox").hidden = true);

/* ================================================================ questions, à propos */
function renderFaq() { $("#faq").innerHTML = CT.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join(""); }
function renderAbout() {
  const T = CT.team || {};
  if (CT.texts.apropos) $("#aboutTx").textContent = CT.texts.apropos;
  $("#staff").innerHTML = (T.staff || []).map(p => `<div class="person"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></div>`).join("") || emptyM("L'équipe sera présentée très bientôt.");
  $("#partners").innerHTML = (T.partners || []).map(p => safeUrl(p.u) ? `<a href="${esc(p.u)}" rel="noopener">${esc(p.t)}</a>` : `<span>${esc(p.t)}</span>`).join("");
  const C = T.credits || []; $("#aCredits").hidden = !C.length;
  $("#credits").innerHTML = C.map(c => `<dt>${esc(c.t)}</dt><dd>${esc(c.d)}</dd>`).join("");
}

/* ================================================================ règlement */
function renderRules() { $("#rules").innerHTML = CT.rules.filter(r => r && (r.t || r.d)).map(r => `<li><b>${esc(r.t)}</b><span>${esc(r.d)}</span></li>`).join(""); }
function renderSign() {
  const s = store.get("rb_signed", null);
  $("#signBtn").hidden = !!s; $("#signed").hidden = !s; $("#signNext").hidden = !s || sent();
  if (s) $("#signed").textContent = s.name;
}
$("#signBtn").addEventListener("click", () => {
  const name = WZ["Nom du personnage"] || store.get("rb_pass_name", "") || (ME && ME.pseudo) || "Passager";
  store.set("rb_signed", { name, at: new Date().toISOString() }); WZ["Règlement accepté"] = "Oui"; saveDraft(); renderSign(); toast("Règlement accepté. Vous pouvez candidater.");
});

/* ================================================================ candidature */
const STEPS = [
  { id: "vous", t: "Vous", hrp: 1, h: "Vous, le joueur", p: "Hors roleplay : pour vous contacter et organiser les sessions.", f: [
    { k: "Pseudo Minecraft", req: 1, max: 16, half: 1 }, { k: "Pseudo Discord", req: 1, max: 40, half: 1 },
    { k: "Âge", req: 1, max: 3, half: 1 }, { k: "Sessions auxquelles vous viendrez", req: 1, type: "sel", half: 1, o: ["Les 9", "7 ou 8", "5 ou 6", "Moins de 5"] },
    { k: "Expérience du roleplay", req: 1, type: "sel", half: 1, o: ["Débutant", "Quelques événements", "Confirmé"] }, { k: "Quart préféré", type: "sel", half: 1, o: ["Jour", "Nuit", "Peu importe"] }] },
  { id: "perso", t: "Personnage", h: "Votre personnage", p: "Celui ou celle que vous incarnerez à bord.", f: [
    { k: "Nom du personnage", req: 1, max: 40 }, { k: "Âge du personnage", req: 1, max: 3, half: 1 }, { k: "Origine", max: 60, half: 1, ph: "Ville ou pays, sur Terre" },
    { k: "Métier sur Terre", req: 1, max: 80, ph: "ex. infirmière à Lyon, soudeur sur un chantier naval…" },
    { k: "Ce qu'il ou elle sait faire", type: "ta", max: 400, ph: "Compétences, talents, défauts…" }] },
  { id: "hist", t: "Histoire", h: "Son histoire", p: "Pas besoin d'un roman : quelques lignes sincères valent mieux qu'une page.", f: [
    { k: "Pourquoi part-il ou elle ?", req: 1, type: "ta", max: 800 }, { k: "Ce qu'il ou elle laisse derrière soi", type: "ta", max: 500 },
    { k: "Un secret (lu seulement par l'organisation)", type: "ta", max: 400, ph: "Facultatif" }] },
  { id: "aff", t: "Affectation", aff: 1, h: "Votre place à bord", p: "", f: [
    { k: "Rôle que vous aimeriez jouer", max: 80, ph: "ex. mécanicien, cuisinière, garde, pilote de navette…" },
    { k: "Prêt à adapter votre personnage pour un poste essentiel ?", req: 1, type: "sel", o: ["Oui", "Oui, après en avoir parlé", "Je préfère garder mon personnage"] },
    { k: "Ce que vous aimeriez vivre pendant l'événement", type: "ta", max: 500 }] },
  { id: "sig", t: "Signature", sig: 1, h: "Relire et signer", p: "Vérifiez votre dossier, puis signez du nom de votre personnage." },
];
const MINUTES = [2, 3, 3, 2, 1];
let WZ = store.get("rb_draft", {}) || {}, step = Math.min(store.get("rb_step", 0) || 0, STEPS.length - 1);
function saveDraft() { store.set("rb_draft", WZ); store.set("rb_step", step); }
function fieldHTML(f) {
  const v = WZ[f.k] ?? "", a = `data-k="${esc(f.k)}"`;
  let c;
  if (f.type === "sel") c = `<select><option value="">Choisir</option>${f.o.map(o => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (f.type === "ta") c = `<textarea rows="4" maxlength="${f.max}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>${esc(v)}</textarea><span class="cnt">${String(v).length} / ${f.max}</span>`;
  else c = `<input maxlength="${f.max || 100}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>`;
  return `<label class="field${f.req ? " req" : ""}" ${a}><span>${esc(f.k)}</span>${c}</label>`;
}
function fieldsHTML(F) { let out = "", buf = []; for (const f of F) { const h = fieldHTML(f); if (f.half) { buf.push(h); if (buf.length === 2) { out += `<div class="two">${buf.join("")}</div>`; buf = []; } } else { out += buf.join("") + h; buf = []; } } return out + buf.join(""); }
const canSend = () => statut() === "ouvertes" || PREVIEW;
function renderWizard() {
  const S = STEPS[step];
  if (S.id === "perso" && !WZ["Nom du personnage"] && store.get("rb_pass_name", "")) WZ["Nom du personnage"] = store.get("rb_pass_name", "");
  if (S.id === "vous" && ME) { if (!WZ["Pseudo Discord"] && ME.pseudo) WZ["Pseudo Discord"] = ME.pseudo; if (!WZ["Pseudo Minecraft"] && ME.minecraft_username) WZ["Pseudo Minecraft"] = ME.minecraft_username; }
  $("#wizSteps").innerHTML = STEPS.map((s, i) => `<li class="${i < step ? "done" : i === step ? "on" : ""}"><i>${i < step ? "✓" : i + 1}</i>${s.t}</li>`).join("");
  const left = MINUTES.slice(step).reduce((a, b) => a + b, 0);
  $("#wizMeta").textContent = `Étape ${step + 1} sur ${STEPS.length} · environ ${left} min · brouillon enregistré sur cet appareil`;
  let html = `<div><h2>${S.hrp ? '<span class="hrp-chip">HRP</span>' : ""}${S.h}</h2>${S.p ? `<p class="lede">${S.p}</p>` : ""}</div>`;
  if (S.aff) html += `<div class="aff"><p><b>Vous ne choisissez pas votre catégorie</b> (équipage, armée, travailleurs ou colons) : elle découle de votre personnage.</p><ul><li>Les postes essentiels de l'équipage et des travailleurs sont attribués avec vous : l'organisation pourra vous proposer d'adapter votre personnage.</li><li>Les meilleurs dossiers, par la qualité et la cohérence de leur roleplay, auront la chance de rejoindre l'équipage.</li></ul></div>`;
  if (S.f) html += fieldsHTML(S.f);
  if (S.sig) {
    const keys = ["Nom du personnage", "Âge du personnage", "Origine", "Métier sur Terre", "Rôle que vous aimeriez jouer", "Pseudo Minecraft", "Pseudo Discord"];
    html += `<dl class="recap">${keys.map(k => `<dt>${esc(k)}</dt><dd>${esc(WZ[k] || "—")}</dd>`).join("")}</dl>
      <label class="check" data-k="Règlement accepté"><input type="checkbox"${WZ["Règlement accepté"] || store.get("rb_signed", null) ? " checked" : ""}><span>J'ai lu le <a href="#reglement">règlement</a> et je l'accepte. J'accepte que ces réponses soient transmises à l'organisation.</span></label>
      <label class="sigline" data-k="Signature"><span class="hint">Signature du passager (nom du personnage)</span><input value="${esc(WZ.Signature || "")}" maxlength="40" autocomplete="off"></label>`;
    if (!canSend()) html += `<p class="hint">Les candidatures ne sont pas encore ouvertes : votre dossier reste sur cet appareil. Revenez à l'ouverture, il n'y aura plus qu'à l'envoyer.</p>`;
    else if (!ME) html += `<p class="hint">Dernière étape : connectez-vous avec Discord, votre dossier sera envoyé aussitôt.</p>`;
  }
  $("#wizBody").innerHTML = html; $("#wizErr").textContent = "";
  $("#wizPrev").style.visibility = step ? "visible" : "hidden";
  const nb = $("#wizNext"); nb.disabled = false;
  nb.textContent = !S.sig ? "Continuer" : !canSend() ? "Envoi possible à l'ouverture" : ME ? "Signer et envoyer" : "Se connecter avec Discord et envoyer";
  if (S.sig && !canSend()) nb.disabled = true;
}
function readStep() {
  for (const w of $$("#wizBody [data-k]")) {
    const k = w.dataset.k, cb = $("input[type=checkbox]", w);
    WZ[k] = cb ? (cb.checked ? "Oui" : "") : (($("input,select,textarea", w) || {}).value || "").trim();
  }
  saveDraft();
}
function checkStep() {
  const S = STEPS[step];
  for (const f of S.f || []) if (f.req && !WZ[f.k]) { $("#wizErr").textContent = "Il manque : " + f.k; const w = $(`#wizBody [data-k="${CSS.escape(f.k)}"]`); w && ($("input,select,textarea", w) || w).focus(); return false; }
  if (S.sig && !WZ["Règlement accepté"]) { $("#wizErr").textContent = "Acceptez le règlement pour envoyer votre candidature."; return false; }
  if (S.sig && !WZ.Signature) { $("#wizErr").textContent = "Signez du nom de votre personnage."; $("#wizBody .sigline input").focus(); return false; }
  return true;
}
const toWiz = () => $("#wiz").scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" });
$("#wizBody").addEventListener("input", e => { const t = e.target; if (t.tagName === "TEXTAREA") { const c = t.nextElementSibling; if (c) c.textContent = t.value.length + " / " + t.maxLength; } readStep(); });
$("#wizBody").addEventListener("change", readStep);
$("#wizPrev").addEventListener("click", () => { readStep(); if (step > 0) { step--; saveDraft(); renderWizard(); toWiz(); } });
$("#wizNext").addEventListener("click", async () => {
  readStep(); if (!checkStep()) return;
  if (step < STEPS.length - 1) { step++; saveDraft(); renderWizard(); toWiz(); return; }
  if (!ME) { login("candidater"); return; }
  const btn = $("#wizNext"); btn.disabled = true; $("#wizErr").textContent = "";
  const body = { "Dossier": dossierNo() }; for (const [k, v] of Object.entries(WZ)) if (v) body[k] = v;
  try {
    await api("/submission/" + CONFIG.formType, { method: "POST", body: {} }).catch(x => { if (x.status !== 409) throw x; });
    await api("/forms/" + CONFIG.formType, { method: "POST", body });
    SUB = { submitted: true }; step = 0; saveDraft();
    if (!store.get("rb_pass_name", "")) { store.set("rb_pass_name", WZ["Nom du personnage"] || ""); $("#passName").value = store.get("rb_pass_name", ""); drawPass(); }
    renderAuth(); renderApply(); renderVoyage(); scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  } catch (x) {
    btn.disabled = false;
    $("#wizErr").textContent = /webhook/i.test(x.message) ? "Le formulaire n'est pas encore branché côté serveur. Prévenez l'organisation." : x.message;
    if (x.status === 409) { SUB = { submitted: true }; renderApply(); }
  }
});
function renderApply() {
  ["#applyOut", "#applyClosed", "#applyDone", "#applyErr", "#wiz"].forEach(s => $(s).hidden = true);
  if (sent()) { $("#applyDone").hidden = false; $("#doneNo").textContent = dossierNo(); return; }
  const st = statut();
  if ((st === "fermees" || st === "complet") && !PREVIEW) {
    $("#applyClosed").hidden = false; $("#closedT").textContent = st === "complet" ? "Le Meridian III affiche complet" : "Candidatures closes";
    $("#closedP").textContent = "Les candidatures sont closes pour ce départ. Suivez le voyage dans les médias et sur Discord."; return;
  }
  if (ME && SUB && SUB.error) { const e = $("#applyErr"); e.hidden = false; $("p", e).textContent = SUB.error; return; }
  $("#wiz").hidden = false; renderWizard();
}
$("#applyRetry").addEventListener("click", refreshMe);

/* ================================================================ mon espace */
async function renderCompte() {
  $("#dosOut").hidden = !!ME; $("#dosIn").hidden = !ME; if (!ME) return;
  const no = dossierNo(), name = WZ["Nom du personnage"] || store.get("rb_pass_name", "") || ME.pseudo || "Passager";
  $("#hello").textContent = "Bonjour, " + (ME.pseudo || name) + ". " + (sent() ? "Votre candidature est entre de bonnes mains." : "Votre place vous attend encore.");
  $("#idNo").textContent = no; $("#idName").textContent = name;
  $("#idPhoto").style.backgroundImage = safeUrl(ME.avatar_url) ? `url("${ME.avatar_url}")` : 'url("assets/patch-meridian.webp")';
  $("#idMc").textContent = ME.minecraft_username || "Non lié";
  $("#idMrz").textContent = ("P<MRD" + plain(name) + "<".repeat(40)).slice(0, 44) + " " + (plain(no) + "<".repeat(20)).slice(0, 20);
  const steps = [["Candidature", sent() ? "Envoyée" : "À compléter"], ["Examen", sent() ? "En cours" : ""], ["Affectation", "Réponse sur Discord"], ["Départ", launchLabel()]];
  $("#track").innerHTML = steps.map(([t, s], i) => `<li class="${sent() ? (i === 0 ? "done" : i === 1 ? "now" : "") : (i === 0 ? "now" : "")}">${t}<small>${esc(s)}</small></li>`).join("");
  $("#trackGo").hidden = sent();
  $("#mcTxt").innerHTML = ME.minecraft_username ? `Lié à <b>${esc(ME.minecraft_username)}</b>. Pour en changer, tapez <b>/link</b> sur le serveur et saisissez le nouveau code.` : "Tapez <b>/link</b> sur le serveur, puis saisissez ici le code à 6 chiffres (valable 5 minutes).";
  const msgs = store.get("rb_msgs", []) || []; $("#msgPanel").hidden = !msgs.length;
  $("#msgs").innerHTML = msgs.map(m => `<div class="minuit-msg">${esc(m.text)}</div><p class="hint">Reçu le ${esc(shortDate(m.at))} · expéditeur inconnu</p>`).join("");
  try { SESS = await api("/me/sessions"); } catch { SESS = null; }
  const cur = SESS && SESS.current_session_id, ua = s => (String(s || "").match(/Firefox|Edg|OPR|Chrome|Safari/) || ["Navigateur"])[0];
  $("#sessList").innerHTML = SESS ? (SESS.sessions || []).filter(x => !x.revoked_at).map(x => `<li><span>${esc(new Date(String(x.created_at).replace(" ", "T") + (/[Z+]/.test(x.created_at) ? "" : "Z")).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }))} · ${esc(ua(x.user_agent))}${x.id === cur ? " <b>(cet appareil)</b>" : ""}</span>${x.id === cur ? "" : `<button class="mini" type="button" data-rv="${esc(x.id)}">Révoquer</button>`}</li>`).join("") : "<li>Sessions indisponibles.</li>";
}
$("#sessList").addEventListener("click", async e => { const id = e.target.dataset && e.target.dataset.rv; if (!id) return; try { await api("/me/sessions/" + encodeURIComponent(id), { method: "DELETE" }); toast("Session révoquée."); renderCompte(); } catch (x) { toast(x.message, true); } });
$("#linkForm").addEventListener("submit", async e => {
  e.preventDefault(); const code = $("#linkCode").value.trim();
  if (!/^\d{6}$/.test(code)) { toast("Le code fait 6 chiffres.", true); return; }
  try { const d = await api("/link/confirm", { method: "POST", body: { code } }); toast("Compte Minecraft lié : " + (d.minecraft_username || "") + "."); $("#linkCode").value = ""; await refreshMe(); }
  catch (x) { toast(x.message, true); }
});
$("#logout").addEventListener("click", async () => {
  try { if (SESS && SESS.current_session_id && !PREVIEW) await api("/me/sessions/" + encodeURIComponent(SESS.current_session_id), { method: "DELETE" }); } catch {}
  store.set(TK, null); ME = null; ADMIN = false; SUB = null; partnerSent = null; renderAuth(); renderVoyage(); toast("Vous êtes déconnecté."); location.hash = "accueil";
});

/* ================================================================ service passagers (bulle) et Minuit */
const sp = $("#sp"), spLog = $("#spLog");
let spGreeted = false, spBusy = false;
function spMsg(txt, kind = "in", who) {
  const m = document.createElement("div"); m.className = "msg " + kind;
  if (kind === "typing") m.innerHTML = "<i></i><i></i><i></i>";
  else { if (who) { const w = document.createElement("span"); w.className = "who"; w.textContent = who; m.append(w); } if (txt) m.append(document.createTextNode(txt)); }
  spLog.append(m); spLog.scrollTop = spLog.scrollHeight; return m;
}
async function iris(txt) { const t = spMsg("", "typing"); await sleep(RM ? 0 : 600 + Math.min(1000, txt.length * 6)); t.remove(); spMsg(txt); }
function spChips() { $("#spQ").innerHTML = CT.faq.map((f, i) => `<button type="button" data-q="${i}">${esc(f.q)}</button>`).join(""); }
function spOpen() {
  $("#spPanel").hidden = false; $("#spHint").hidden = true; $("#spBadge").hidden = true; ss.set("rb_sp_hint", "1");
  $("#spBtn").setAttribute("aria-expanded", "true");
  if (!spGreeted) { spGreeted = true; iris("Bonjour et bienvenue chez Alterra. Je suis Iris, du service passagers. Choisissez une question ou écrivez la vôtre."); }
  if (matchMedia("(pointer:fine)").matches) setTimeout(() => $("#spInput").focus({ preventScroll: true }), 50);
}
const spReset = () => { sp.classList.remove("glitch"); $("#spTitle").textContent = "Iris · Service passagers"; $("#spState").innerHTML = '<i class="led"></i> En ligne · répond en quelques secondes'; };
function spClose() { $("#spPanel").hidden = true; $("#spBtn").setAttribute("aria-expanded", "false"); if (sp.classList.contains("glitch")) spReset(); }
$("#spBtn").addEventListener("click", () => $("#spPanel").hidden ? spOpen() : spClose());
$("#spClose").addEventListener("click", spClose);
$("#spHintX").addEventListener("click", e => { e.stopPropagation(); $("#spHint").hidden = true; ss.set("rb_sp_hint", "1"); });
$("#spHint").addEventListener("click", spOpen);
document.addEventListener("click", e => { if (e.target.closest("[data-open-chat]")) spOpen(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#spPanel").hidden) spClose(); });
async function ask(q, ans) {
  if (spBusy) return; spBusy = true; $$("#spQ button").forEach(x => x.disabled = true);
  spMsg(q, "out"); await iris(ans);
  spBusy = false; $$("#spQ button").forEach(x => x.disabled = false);
}
$("#spQ").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (!b) return; const f = CT.faq[+b.dataset.q]; if (f) ask(f.q, f.a); });
const STOP = new Set("comment pour avec dans quoi quel quelle quels quelles faut peut puis vous nous votre leur cette etre avoir sont elle elles mais donc alors aussi tout tous plus moins bien".split(" "));
const words = s => (String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9]{4,}/g) || []).filter(w => !STOP.has(w));
$("#spForm").addEventListener("submit", e => {
  e.preventDefault(); const q = $("#spInput").value.trim(); if (!q || spBusy) return; $("#spInput").value = "";
  const W = words(q); let best = null, score = 0;
  CT.faq.forEach(f => { const Q = words(f.q), A = words(f.a); let s = 0; for (const w of W) { const k = w.slice(0, 5); if (Q.some(x => x.startsWith(k))) s += 2; else if (A.some(x => x.startsWith(k))) s += 1; } if (s > score) { score = s; best = f; } });
  if (best && score >= 2) ask(q, best.a);
  else ask(q, "Je n'ai pas de réponse toute prête à cette question. Vous pouvez écrire directement à l'organisation depuis la page « Aide » : elle vous répondra sur Discord.");
});
// la bulle se manifeste une fois par visite, comme sur un vrai site marchand
setTimeout(() => { if ($("#spPanel").hidden && !ss.get("rb_sp_hint") && current !== "candidater") { $("#spHint").hidden = false; $("#spBadge").hidden = false; } }, 25000);
// Minuit : une seule fois par visiteur, il prend la main sur la conversation
let minuitT = null;
function armMinuit() {
  clearTimeout(minuitT);
  if (CT.texts.minuit === "off" || store.get("rb_minuit", false)) return;
  minuitT = setTimeout(async () => {
    if (document.hidden || spBusy || ["intranet", "candidater"].includes(current) || !$("#lightbox").hidden) { armMinuit(); return; }
    store.set("rb_minuit", true);
    const text = CT.texts.minuitMsg || DEF.texts.minuitMsg;
    store.set("rb_msgs", [...(store.get("rb_msgs", []) || []), { text, at: new Date().toISOString() }]);
    spBusy = true;
    if (!RM) { document.body.classList.add("glitch"); await sleep(900); document.body.classList.remove("glitch"); }
    spOpen(); sp.classList.add("glitch");
    $("#spTitle").textContent = "Connexion inconnue"; $("#spState").textContent = "Canal non chiffré";
    const m = spMsg("", "m", "// M."), tx = document.createTextNode(""); m.append(tx);
    for (const ch of text) { tx.textContent += ch; spLog.scrollTop = spLog.scrollHeight; await sleep(RM ? 0 : ch === "\n" ? 240 : 32); }
    await sleep(1800); spReset(); spBusy = false;
    await iris("Excusez-moi, nous avons eu une perturbation sur la ligne. Puis-je vous aider ?");
  }, 70000);
}


/* ================================================================ formulaires : aide et partenariat */
const FORMS = {
  aide: { btn: "Envoyer au staff", f: [
    { k: "Pseudo Minecraft", max: 16, half: 1, pre: "mc" }, { k: "Pseudo Discord", req: 1, max: 40, half: 1, pre: "dc" },
    { k: "Sujet", req: 1, type: "sel", o: ["Question sur la candidature", "Problème de connexion ou de site", "Bug ou problème en jeu", "Signalement d'un joueur", "Question sur le règlement", "Autre"] },
    { k: "Votre message", req: 1, type: "ta", max: 900, ph: "Expliquez le problème : ce qui s'est passé, quand, avec qui…" }] },
  partner: { btn: "Envoyer ma demande de partenariat", f: [
    { k: "Nom ou pseudo", req: 1, max: 60, half: 1 }, { k: "Pseudo Discord", req: 1, max: 40, half: 1, pre: "dc" },
    { k: "Type de profil", req: 1, type: "sel", half: 1, o: ["Créateur de contenu", "Studio ou équipe", "Communauté ou serveur", "Marque ou sponsor", "Autre"] },
    { k: "Plateforme principale", max: 60, half: 1, ph: "Twitch, YouTube, TikTok…" },
    { k: "Lien (chaîne, serveur, site)", req: 1, max: 200, ph: "https://…" },
    { k: "Ce que vous proposez", req: 1, type: "ta", max: 800, ph: "Votre projet, votre audience, ce que vous aimeriez faire avec Rebirth Project…" },
    { k: "J'accepte que ces informations soient transmises à l'organisation", req: 1, type: "chk" }] },
};
function formFieldHTML(f) {
  const a = `data-k="${esc(f.k)}"${f.pre ? ` data-pre="${f.pre}"` : ""}`;
  if (f.type === "chk") return `<label class="check" ${a}><input type="checkbox"><span>${esc(f.k)}${f.req ? " *" : ""}</span></label>`;
  let c;
  if (f.type === "sel") c = `<select><option value="">Choisir</option>${f.o.map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
  else if (f.type === "ta") c = `<textarea rows="5" maxlength="${f.max}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}></textarea>`;
  else c = `<input maxlength="${f.max || 100}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>`;
  return `<label class="field${f.req ? " req" : ""}" ${a}><span>${esc(f.k)}</span>${c}</label>`;
}
function buildForm(t) {
  const F = FORMS[t]; let out = "", buf = [];
  for (const f of F.f) { const h = formFieldHTML(f); if (f.half) { buf.push(h); if (buf.length === 2) { out += `<div class="two">${buf.join("")}</div>`; buf = []; } } else { out += buf.join("") + h; buf = []; } }
  $("#f-" + t).innerHTML = out + buf.join("") + `<p class="wiz-err" role="status" style="padding:0"></p><button class="btn" type="button" data-send="${t}">${F.btn}</button>`;
}
function prefillForm(t) {
  if (!ME) return;
  $$(`#f-${t} [data-pre]`).forEach(w => { const i = $("input", w); if (i && !i.value) i.value = (w.dataset.pre === "mc" ? ME.minecraft_username : ME.pseudo) || ""; });
}
const AIDE_KEY = "rb_aide_last", DAY = 864e5;
let aideTimer = null;
function renderAide() {
  const last = store.get(AIDE_KEY, 0), left = last ? Math.max(0, last + DAY - Date.now()) : 0;
  $("#aideWait").hidden = !left; $("#f-aide").hidden = !!left;
  clearInterval(aideTimer);
  if (left) {
    const tick = () => { const l = Math.max(0, last + DAY - Date.now()), s = Math.floor(l / 1e3); $("#aideT").textContent = `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, "0")} min`; if (!l) { clearInterval(aideTimer); renderAide(); } };
    tick(); aideTimer = setInterval(tick, 30000);
  } else prefillForm("aide");
}
let partnerSent = null;
async function renderPartner() {
  const q = s => $(`#partnerBox [data-s="${s}"]`);
  ["out", "lock", "form"].forEach(s => q(s).hidden = true);
  if (!ME) { q("out").hidden = false; return; }
  if (partnerSent === null) { try { partnerSent = !!(await api("/submission/" + CONFIG.forms.partner, { keep: true })).submitted; } catch { partnerSent = false; } }
  q("lock").hidden = !partnerSent; q("form").hidden = partnerSent; if (!partnerSent) prefillForm("partner");
}
const reserved = {};
async function sendForm(t) {
  const box = $("#f-" + t), st = $(".wiz-err", box), btn = $("[data-send]", box), body = {}, type = CONFIG.forms[t];
  if (ME) body["Compte ReLink"] = (ME.pseudo || "") + (ME.discord_id ? " (" + ME.discord_id + ")" : "");
  for (const w of $$("[data-k]", box)) {
    const cb = $("input[type=checkbox]", w), v = cb ? (cb.checked ? "Oui" : "") : (($("input,select,textarea", w) || {}).value || "").trim();
    const f = FORMS[t].f.find(x => x.k === w.dataset.k);
    if (f && f.req && !v) { st.textContent = "Il manque : " + f.k; ($("input,select,textarea", w) || w).focus(); return; }
    if (v) body[w.dataset.k] = v;
  }
  btn.disabled = true; st.textContent = "Envoi en cours…";
  try {
    if (t === "partner" && !reserved[t]) { await api("/submission/" + type, { method: "POST", body: {} }).catch(x => { if (x.status !== 409) throw x; }); reserved[t] = 1; }
    await api("/forms/" + type, { method: "POST", body });
    st.textContent = ""; btn.disabled = false; delete reserved[t];
    if (t === "aide") { $$("#f-aide textarea, #f-aide select").forEach(e => e.value = ""); store.set(AIDE_KEY, Date.now()); renderAide(); toast("Message envoyé. L'organisation vous répondra sur Discord."); }
    else { partnerSent = true; renderPartner(); toast("Demande envoyée. Merci, nous revenons vers vous sur Discord."); }
  } catch (x) {
    btn.disabled = false;
    if (t === "aide" && x.status === 429) { store.set(AIDE_KEY, Date.now()); renderAide(); return; }
    if (x.status === 409 && t === "partner") { partnerSent = true; renderPartner(); return; }
    st.textContent = /webhook/i.test(x.message) ? "Ce formulaire n'est pas encore branché côté serveur. Prévenez l'organisation sur Discord." : x.message;
  }
}
document.addEventListener("click", e => { const s = e.target.closest("[data-send]"); if (s) sendForm(s.dataset.send); });
buildForm("aide"); buildForm("partner");

/* ================================================================ intranet */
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
  ["Attribuer les 22 personnages spéciaux", "Event", "todo", 2], ["Fixer la date du premier départ", "Event", "todo", 1], ["Relire et publier le règlement", "Event", "todo", 1],
];
let areaF = "Toutes", dragId = null;
async function saveKey(key, val, ok) {
  try { await api("/admin/site/content/" + key, { method: "PUT", body: val }); CT[key] = val; if (!PREVIEW) store.set("rb_content_cache", Object.assign(store.get("rb_content_cache", {}) || {}, { [key]: val })); renderAll(); if (ok) toast(ok); return true; }
  catch (x) { toast("Enregistrement refusé : " + x.message, true); return false; }
}
$("#admTabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; $$("#admTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); $$("#admBody [data-p]").forEach(p => p.hidden = p.dataset.p !== b.dataset.t); });
function renderAdmin() {
  $("#admLock").hidden = ADMIN; $("#admBody").hidden = !ADMIN;
  if (!ADMIN) { $("#admLockP").textContent = ME ? "Ce compte n'a pas la permission rebirth.edit. Elle se donne dans le panel ReLink." : "Connectez-vous avec un compte de l'organisation."; $("#admLock .btn").hidden = !!ME; return; }
  const T = (CT.dev || []).slice(), live = T.filter(t => t.status !== "drop"), done = live.filter(t => t.status === "done").length, nx = nextSession();
  $("#kpis").innerHTML = `<div><b>${live.length ? Math.round(done * 100 / live.length) : 0} %</b><span>des tâches actives faites</span></div><div><b>${T.filter(t => t.status === "doing").length}</b><span>en cours</span></div><div><b>${T.filter(t => t.status === "test").length}</b><span>à tester en jeu</span></div><div><b>${T.filter(t => t.prio === 1 && !["done", "drop"].includes(t.status)).length}</b><span>urgentes ouvertes</span></div><div><b>${nx ? "Session " + nx.n : "—"}</b><span>${nx && nx.date ? esc(fmtDate(nx.date, false)) : "prochaine session sans date"}</span></div>`;
  $("#prog").innerHTML = AREAS.map(a => { const L = live.filter(t => t.area === a), d = L.filter(t => t.status === "done").length; return `<div class="r"><span>${a}</span><div class="bar-g"><i style="width:${L.length ? Math.round(d * 100 / L.length) : 0}%"></i></div><span>${d}/${L.length}</span></div>`; }).join("");
  $("#importBacklog").hidden = T.length > 0;
  $("#areaChips").innerHTML = ["Toutes", ...AREAS].map(a => `<button class="chip" type="button" data-a="${a}" aria-pressed="${a === areaF}">${a}</button>`).join("");
  const F = T.filter(t => areaF === "Toutes" || t.area === areaF).sort((a, b) => (a.prio || 2) - (b.prio || 2) || (b.at || 0) - (a.at || 0));
  $("#kb").innerHTML = COLS.map(([k, l]) => { const C = F.filter(t => (t.status || "todo") === k); return `<div class="col" data-col="${k}"><h4><span>${l}</span><span>${C.length}</span></h4>${C.map(t => `<div class="card" draggable="true" data-id="${esc(t.id)}"><div class="m"><span class="tag">${esc(t.area)}</span><span class="p${t.prio || 2}">${t.prio === 1 ? "Urgent" : t.prio === 3 ? "Plus tard" : "Normal"}</span></div><div class="t">${esc(t.title)}</div>${t.note ? `<div class="n">${esc(t.note)}</div>` : ""}<div class="acts"><select data-mv="${esc(t.id)}" aria-label="État">${COLS.map(([k2, l2]) => `<option value="${k2}"${k2 === (t.status || "todo") ? " selected" : ""}>${l2}</option>`).join("")}</select><button class="mini" type="button" data-ed="${esc(t.id)}">Modifier</button></div></div>`).join("")}</div>`; }).join("");
  renderSessEdit(); fillTexts(); renderListEd(); renderGenEd();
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
  d.innerHTML = `<form class="form"><h3>${id ? "Modifier la tâche" : "Nouvelle tâche"}</h3><label class="field"><span>Intitulé</span><input name="title" maxlength="140" required></label><div class="two"><label class="field"><span>Chantier</span><select name="area">${AREAS.map(a => `<option>${a}</option>`).join("")}</select></label><label class="field"><span>Priorité</span><select name="prio"><option value="1">Urgent</option><option value="2">Normal</option><option value="3">Plus tard</option></select></label></div><label class="field"><span>État</span><select name="status">${COLS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><label class="field"><span>Notes</span><textarea name="note" maxlength="1500"></textarea></label><div class="acts">${id ? '<button class="btn line sm" type="button" data-x="del">Supprimer</button>' : ""}<button class="btn line sm" type="button" data-x="no">Annuler</button><button class="btn sm" type="submit">Enregistrer</button></div></form>`;
  const f = $("form", d); f.title.value = t.title || ""; f.area.value = t.area || "Mod"; f.prio.value = String(t.prio || 2); f.status.value = t.status || "todo"; f.note.value = t.note || "";
  const close = () => { d.remove(); removeEventListener("keydown", ek); }, ek = e => { if (e.key === "Escape") close(); }; addEventListener("keydown", ek);
  d.addEventListener("click", async e => { if (e.target === d) return close(); const x = e.target.closest("[data-x]"); if (!x) return; if (x.dataset.x === "no") close(); if (x.dataset.x === "del") { if (x.dataset.sure) { await saveKey("dev", (CT.dev || []).filter(t => t.id !== id), "Tâche supprimée."); close(); renderAdmin(); } else { x.dataset.sure = 1; x.textContent = "Confirmer la suppression"; } } });
  f.addEventListener("submit", async e => { e.preventDefault(); if (!f.title.value.trim()) return; await setTask(id || uid(), { title: f.title.value.trim(), area: f.area.value, prio: +f.prio.value, status: f.status.value, note: f.note.value.trim() }); close(); renderAdmin(); });
  document.body.append(d); f.title.focus();
}
let sessDirty = false;
function renderSessEdit() { if (sessDirty) return; $("#sedit").innerHTML = sessArr().map(s => `<div class="s" data-n="${s.n}"><b>${s.n === 0 ? "Pré-session (équipage)" : "Session " + s.n}</b><input type="datetime-local" aria-label="Date" value="${esc(s.date)}"><select aria-label="État"><option value="plan"${s.status !== "done" ? " selected" : ""}>À venir</option><option value="done"${s.status === "done" ? " selected" : ""}>Jouée</option></select><input type="text" maxlength="80" placeholder="Note publique (facultatif)" aria-label="Note" value="${esc(s.title)}"></div>`).join(""); }
$("#sedit").addEventListener("input", () => sessDirty = true);
$("#saveSess").addEventListener("click", async () => { const L = $$("#sedit .s").map(r => { const i = $$("input", r); return { n: +r.dataset.n, date: i[0].value, status: $("select", r).value, title: i[1].value.trim() }; }); if (await saveKey("sessions", L, "Sessions enregistrées.")) { sessDirty = false; renderAdmin(); } });
$("#newsForm").addEventListener("submit", async e => { e.preventDefault(); const t = $("#nTitle").value.trim(), b = $("#nBody").value.trim(); if (!t || !b) return; if (await saveKey("news", [{ id: uid(), title: t, body: b, at: Date.now() }, ...(CT.news || [])].slice(0, 30), "Communiqué publié.")) { $("#nTitle").value = ""; $("#nBody").value = ""; } });
$("#newsAdm").addEventListener("click", e => { const b = e.target.closest("[data-delnews]"); if (b) saveKey("news", (CT.news || []).filter(n => n.id !== b.dataset.delnews), "Communiqué retiré."); });
let textsDirty = false;
const TF = { tStatut: "statut", tDepart: "depart", tHoraires: "horaires", tDiscord: "discord", tModpack: "modpack", tServeur: "serveur", tMinuit: "minuit", tMinuitMsg: "minuitMsg", tApropos: "apropos" };
function fillTexts() { if (textsDirty) return; for (const [id, k] of Object.entries(TF)) $("#" + id).value = CT.texts[k] || (k === "statut" ? "bientot" : k === "minuit" ? "on" : ""); }
$("#textsForm").addEventListener("input", () => textsDirty = true);
$("#textsForm").addEventListener("submit", async e => {
  e.preventDefault();
  for (const id of ["#tDiscord", "#tModpack"]) { const v = $(id).value.trim(); if (v && !safeUrl(v)) { toast("Les liens doivent commencer par https://", true); return; } }
  const v = {}; for (const [id, k] of Object.entries(TF)) v[k] = $("#" + id).value.trim();
  v.minuitMsg = v.minuitMsg || DEF.texts.minuitMsg;
  if (await saveKey("texts", v, "Textes enregistrés.")) textsDirty = false;
});
let edRules = null, edFaq = null;
function renderListEd() {
  if (!edRules) edRules = CT.rules.map(r => ({ ...r })); if (!edFaq) edFaq = CT.faq.map(r => ({ ...r }));
  $("#rulesEd").innerHTML = edRules.map((r, i) => `<div class="it" data-i="${i}"><input data-f="t" maxlength="90" placeholder="Titre de l'article" value="${esc(r.t)}"><textarea data-f="d" maxlength="900" placeholder="Texte de l'article">${esc(r.d)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("") || '<p class="hint">Aucun article pour l\'instant.</p>';
  $("#faqEd").innerHTML = edFaq.map((r, i) => `<div class="it" data-i="${i}"><input data-f="q" maxlength="140" placeholder="Question" value="${esc(r.q)}"><textarea data-f="a" maxlength="900" placeholder="Réponse">${esc(r.a)}</textarea><div><button class="mini" type="button" data-rm="${i}">Retirer</button></div></div>`).join("");
}
const bindEd = (sel, get) => { $(sel).addEventListener("input", e => { const it = e.target.closest(".it"), f = e.target.dataset.f; if (it && f) get()[+it.dataset.i][f] = e.target.value; }); $(sel).addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { get().splice(+b.dataset.rm, 1); renderListEd(); } }); };
bindEd("#rulesEd", () => edRules); bindEd("#faqEd", () => edFaq);
$("#addRule").addEventListener("click", () => { edRules.push({ t: "", d: "" }); renderListEd(); $("#rulesEd .it:last-child input").focus(); });
$("#addFaq").addEventListener("click", () => { edFaq.push({ q: "", a: "" }); renderListEd(); $("#faqEd .it:last-child input").focus(); });
$("#saveRules").addEventListener("click", () => saveKey("rules", edRules.filter(r => r.t || r.d), "Règlement enregistré."));
$("#saveFaq").addEventListener("click", () => saveKey("faq", edFaq.filter(r => r.q && r.a), "Questions enregistrées."));
/* listes simples : médias et équipe (contenu « media » et « team ») */
const GEN = {
  "media.trailers": [["t", "Titre"], ["u", "Lien YouTube (https://…)"]], "media.lives": [["t", "Nom de la chaîne"], ["u", "Lien du live (https://…)"]],
  "media.shots": [["t", "Légende"], ["u", "Adresse de l'image (https://…)"]], "team.staff": [["t", "Nom ou pseudo"], ["d", "Rôle"]],
  "team.partners": [["t", "Nom"], ["u", "Lien (https://…, facultatif)"]], "team.credits": [["t", "Rôle"], ["d", "Noms"]],
};
const genBuf = {};
function renderGenEd() {
  for (const box of $$("#admBody [data-ed]")) {
    const path = box.dataset.ed, [key, sub] = path.split("."), F = GEN[path];
    if (!genBuf[path]) genBuf[path] = ((CT[key] || {})[sub] || []).map(x => ({ ...x }));
    box.innerHTML = genBuf[path].map((it, i) => `<div class="it2" data-i="${i}">${F.map(([f, ph]) => `<input data-f="${f}" maxlength="300" placeholder="${esc(ph)}" value="${esc(it[f] || "")}">`).join("")}<button class="mini" type="button" data-grm="${i}">Retirer</button></div>`).join("")
      + `<div class="row"><button class="btn sm line" type="button" data-gadd>Ajouter</button><button class="btn sm" type="button" data-gsave>Enregistrer</button></div>`;
  }
}
$("#admBody").addEventListener("input", e => { const box = e.target.closest(".list-ed[data-ed]"), it = e.target.closest(".it2"); if (box && it) genBuf[box.dataset.ed][+it.dataset.i][e.target.dataset.f] = e.target.value; });
$("#admBody").addEventListener("click", async e => {
  const box = e.target.closest(".list-ed[data-ed]"); if (!box) return; const path = box.dataset.ed, [key, sub] = path.split(".");
  if (e.target.closest("[data-gadd]")) { genBuf[path].push({}); renderGenEd(); const L = $$(".it2 input", box); L[L.length - 2]?.focus(); return; }
  const rm = e.target.closest("[data-grm]"); if (rm) { genBuf[path].splice(+rm.dataset.grm, 1); renderGenEd(); return; }
  if (e.target.closest("[data-gsave]")) {
    const L = genBuf[path].filter(x => x.t || x.u || x.d);
    if (L.some(x => x.u && !safeUrl(x.u))) { toast("Les liens doivent commencer par https://", true); return; }
    await saveKey(key, Object.assign({}, CT[key], { [sub]: L }), "Enregistré.");
  }
});

/* ================================================================ démarrage */
function renderAll() {
  renderAnnonce(); renderFlip(); renderVoyage(); renderInfos(); renderMedia(); renderFaq(); renderAbout(); renderRules(); spChips(); drawPass();
  if (current === "candidater") renderApply();
  if (current === "intranet") renderAdmin();
  if (current === "compte") renderCompte();
  if (current === "reglement") renderSign();
}
renderAll(); loadFonts();
(async () => {
  await oauthCallback();
  route();
  await Promise.all([loadContent(), loadMe()]);
  renderAuth(); renderAll(); if (current) enter(current);
  armMinuit();
})();

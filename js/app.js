"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const GROUND = { orbit: "#ff5f38", night: "#d4d6d0", blue: "#bfd0ff", paper: "#ffbfd2", mint: "#123f30", minimal: "#ececea",
  aurum: "#e6d2a0", neon: "#ff9ad2", cosmos: "#ffc163", tide: "#93e2d5", tempo: "#d0f957", echo: "#fff0b3", flora: "#92cf9d", prisma: "#d9dde6", skyline: "#b9a8f2", rodina: "#c3122f", atelier: "#bad8d5", pop: "#ffe45c" };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- state ---------- */
let card = { ...EMPTY }, sharing = false, offer = false, freely = false, qrMode = "link", landing = "orbit";
try {
  const saved = JSON.parse(localStorage.getItem("intro-card") || "null");
  if (saved && typeof saved === "object") for (const k in EMPTY) if (typeof saved[k] === typeof EMPTY[k]) card[k] = saved[k];
  if (!THEMES.includes(card.theme)) card.theme = "orbit";
} catch {}
landing = card.theme;
let received = null, brokenLink = false;
try { received = decodeHash(location.hash); } catch { brokenLink = true; }

function store() { try { localStorage.setItem("intro-card", JSON.stringify(card)); } catch {} }
const clean = c => { const o = { ...c }; FIELDS.forEach(f => o[f] = o[f].trim()); return splitSites(o); };
let toastTimer;
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 3000); }
function setGround(theme) { document.documentElement.dataset.theme = theme; $("meta[name=theme-color]")?.setAttribute("content", GROUND[theme]); }

/* ---------- landing ---------- */
// What the landing cards show: the visitor's own details as soon as there is a name.
const shown = theme => ({ ...(card.name.trim() ? clean(card) : { ...sample(), role: card.role.trim() || t("ph").role }), theme, accent: "" });

function paintHero() {
  const c = shown(landing);
  $("#hero-card").innerHTML = heroHtml(c);
  $("#ph-face").textContent = initials(c.name);
  $("#ph-name").textContent = c.name;
  $("#ph-role").textContent = c.role;
  if (!$(`#hero-swatches [data-theme=${landing}]`)) $("#hero-swatches").innerHTML = swatchesHtml(landing);
  $$("#hero-swatches button").forEach(b => b.setAttribute("aria-pressed", b.dataset.theme === landing));
  paintCompare();
  paintMotion();
}
function paintWall() {
  $("#wall").innerHTML = wallHtml(shown);
}
let wallTimer, refreshMotion;
function paintLanding(now) { paintHero(); clearTimeout(wallTimer); if (now) paintWall(); else wallTimer = setTimeout(paintWall, 150); }
function paintMotion() {
  const c = cmpCard({ ...clean(card), theme: landing, accent: "" });
  $("#mo-a").innerHTML = motionYours(c);
  $("#mo-b").innerHTML = motionTheirs(c);
}
function paintCompare() {
  const c = cmpCard({ ...clean(card), theme: landing, accent: "" });
  $("#n-old").textContent = typedCount(c);
  $("#cmp-paper").innerHTML = paperHtml(c);
  $("#cmp-keys").innerHTML = keysHtml(c);
  $("#cmp-card").innerHTML = cardHtml(c, { qr: qrSvg(vcard(c)) });
  $("#cmp-sheet").innerHTML = sheetHtml(c);
}

function pickLanding(theme) {
  landing = card.theme = theme; card.accent = ""; store(); setGround(theme); paintHero();
  if (!calm.matches) $("#hero-card .card").animate([{ transform: "rotateY(70deg)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = received ? received.name + " | intro." : t("title");
  $$("[data-t]").forEach(el => el.textContent = t(el.dataset.t));
  $$("[data-h]").forEach(el => el.innerHTML = t(el.dataset.h));
  $$("[data-p]").forEach(el => el.placeholder = t(el.dataset.p));
  $$("[data-a]").forEach(el => el.setAttribute("aria-label", t(el.dataset.a)));
  $$("[data-list]").forEach(el => el.innerHTML = listHtml(el.dataset.list));
  $$("[data-lang]").forEach(el => { el.textContent = lang === "bg" ? "EN" : "БГ"; el.setAttribute("aria-label", t("otherLang")); });
  $("#terms-text").innerHTML = termsHtml();
  $("#vs").innerHTML = versusHtml();
  $("#faq").innerHTML = faqHtml();
  $("#hero-swatches").innerHTML = swatchesHtml(landing);
  $("#mo-steps").innerHTML = motionSteps();
  $$("[data-demo-qr]").forEach(el => el.innerHTML = qrSvg(vcard(sample())));
  paintLanding(true);
  refreshMotion?.();
  if ($("#editor").open) paintEditor();
  if (received) paintProfile();
}

/* ---------- editor ---------- */
// The card that leaves this device: without Premium it is the free design, and the draft keeps everything.
const outgoing = () => freely && !hasPremium() ? plain(clean(card)) : clean(card);
const TYPES = { email: ["email", "email"], phone: ["tel", "tel"], website: ["url", "url"], website2: ["url", "off"], name: ["text", "name"], role: ["text", "organization-title"], company: ["text", "organization"], linkedin: ["text", "off"], instagram: ["text", "off"] };
const fieldHtml = f => `<label class="f f-${f}" for="e-${f}"><span>${t(f)}</span><input id="e-${f}" data-f="${f}" type="${TYPES[f][0] === "url" ? "text" : TYPES[f][0]}" inputmode="${TYPES[f][0]}" autocomplete="${TYPES[f][1]}" maxlength="${LIMITS[f]}" placeholder="${esc(t("ph")[f])}" value="${esc(card[f])}" aria-describedby="err-${f}"><small class="err" id="err-${f}" role="alert"></small></label>`;
const COLORS = ["#ff5f38", "#e11d48", "#ffd12e", "#0a7d55", "#1f3dff", "#14110f"];

function openEditor(theme) {
  if (theme) { card.theme = theme; card.accent = ""; store(); }
  sharing = offer = false; paintEditor(); $("#editor").showModal(); document.body.classList.add("locked");
  $("#ed-panel").scrollTop = 0;
  if (matchMedia("(hover:hover)").matches) $(card.name ? "#ed-title" : "#e-name").focus();
}
function paintPreview() {
  const c = sharing ? outgoing() : clean(card), text = sharing && qrMode === "offline" ? vcard(c) : sharing ? shareUrl(c) : vcard({ ...c, name: c.name || t("ph").name });
  $("#ed-card").innerHTML = cardHtml(c, { qr: qrSvg(text), empty: { name: t("yourName"), role: t("role") } });
  $("#ed-hint").textContent = t("edHint");
  $("#editor").dataset.theme = c.theme; setGround(c.theme);
}
function paintEditor() {
  const panel = $("#ed-panel");
  $("#editor").classList.toggle("sharing", sharing || offer);
  panel.innerHTML = sharing ? shareHtml() : offer ? offerHtml() : `<h2 id="ed-title" tabindex="-1">${t("edTitle")}</h2><p class="sub">${t("edLead")}</p>
<form id="ed-form" novalidate><div class="fields">${["name", "role", "company", "phone", "email", "website"].map(fieldHtml).join("")}</div>
<details class="more" ${card.website2 || card.linkedin || card.instagram ? "open" : ""}><summary>${t("moreLinks")}</summary><div class="fields">${["website2", "linkedin", "instagram"].map(fieldHtml).join("")}</div></details>
<fieldset><legend>${t("look")}</legend>${[["moving", ANIMATED], ["still", STILL]].map(([kind, list]) => `<p class="picks-head">${t(kind)}</p><div class="picks">${list.map(th => `<button type="button" class="sw-${th}" data-look="${th}" aria-pressed="${card.theme === th}"><i></i>${THEME_NAMES[th]}</button>`).join("")}</div>`).join("")}</fieldset>
<fieldset id="colors"><legend>${t("color")}</legend><div class="dots"><button type="button" class="dot auto" data-color="" aria-label="${t("colorAuto")}" title="${t("colorAuto")}"></button>${COLORS.map(c => `<button type="button" class="dot" style="--c:${c}" data-color="${c}" aria-label="${c}"></button>`).join("")}<label class="dot own" title="${t("colorOwn")}"><input type="color" id="own" aria-label="${t("colorOwn")}" value="${card.accent || "#ff5f38"}"></label></div></fieldset>
<fieldset><legend>${t("logo")}</legend><div class="logo-row"><label class="btn line"><input type="file" id="logo-file" accept="image/png,image/jpeg,image/webp">${t("addLogo")}</label><button type="button" class="link" id="logo-drop">${t("dropLogo")}</button></div></fieldset>
<label class="switch"><input type="checkbox" id="brand" ${card.brand ? "checked" : ""}><span>${t("brandOn")}</span></label>
<label class="switch keep"><input type="checkbox" id="keep" ${keepId ? "checked" : ""}><span>${t("keep")}</span></label>
<button type="button" class="link clear" id="clear">${t("start")}</button><div id="sure" class="sure" hidden><span>${t("startSure")}</span><button type="button" class="link" id="clear-yes">${t("yesClear")}</button><button type="button" class="link" id="clear-no">${t("no")}</button></div>
<div class="dock"><button class="btn dark big">${t("ready")}</button></div></form>`;
  marks(); paintPreview();
}
function marks() {
  if (sharing || offer) return;
  $$("[data-look]").forEach(b => b.setAttribute("aria-pressed", b.dataset.look === card.theme));
  $$("[data-color]").forEach(b => b.setAttribute("aria-pressed", b.dataset.color === card.accent));
  $(".own").classList.toggle("on", !!card.accent && !COLORS.includes(card.accent));
  $("#colors").hidden = card.theme === "minimal";
  $("#logo-drop").hidden = !card.logo;
}
function shareHtml() {
  return `<h2 id="ed-title" tabindex="-1">${t("shTitle")}</h2><p class="sub">${t("shLead")}</p>
<div class="qr-box" id="qr-box"></div>
<div class="modes" role="group"><button type="button" data-mode="link">${t("qrLink")}</button><button type="button" data-mode="offline">${t("qrOffline")}</button></div><p class="sub" id="mode-note"></p>
<div class="acts"><button type="button" class="btn dark big" data-do="${navigator.share ? "send" : "copy"}">${t(navigator.share ? "send" : "copy")}</button>
${navigator.share ? `<button type="button" class="btn line" data-do="copy">${t("copy")}</button>` : ""}${["big", "wall", "png", "vcf"].map(a => `<button type="button" class="btn line" data-do="${a}">${t(a)}</button>`).join("")}</div>
${walletKinds().length ? `<div class="acts wallet">${walletHtml()}</div><p class="fine">${t("walletNote")}</p>` : ""}
<label class="manual" id="manual" hidden><span>${t("copyFail")}</span><input id="manual-link" readonly></label>
${outgoing().logo ? `<p class="fine">${t("logoNote")}</p>` : ""}
<div class="share-end"><a class="link" id="open-as" data-clarity-mask="true" target="_blank" rel="noopener">${t("open")}</a><button type="button" class="link" id="back">${t("back")}</button></div>`;
}
function paintCode() {
  const c = outgoing(), svg = qrSvg(qrMode === "link" ? shareUrl(c) : vcard(c));
  $("#qr-box").innerHTML = svg || `<p>${t("errQr")}</p>`;
  $("#mode-note").textContent = t(qrMode === "link" ? "qrLinkD" : "qrOfflineD");
  $$("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === qrMode));
  $("#open-as").href = shareUrl(c, true);
  paintPreview();
}
function problems() {
  const c = clean(card), out = {};
  if (!c.name) out.name = t("errName");
  if (c.email && !isEmail(c.email)) out.email = t("errEmail");
  for (const f of ["website", "website2"]) if (c[f] && !webUrl(c[f])) out[f] = t("errWeb");
  return out;
}
function closeAll(e) { e.closest("dialog").close(); }

$("#ed-panel").addEventListener("input", e => {
  const f = e.target.dataset.f;
  if (f) {
    card[f] = e.target.value; store(); paintPreview();
    if (e.target.getAttribute("aria-invalid") && !problems()[f]) { e.target.removeAttribute("aria-invalid"); $("#err-" + f).textContent = ""; }
  } else if (e.target.id === "own") { card.accent = e.target.value; store(); marks(); paintPreview(); }
  else if (e.target.id === "brand") { card.brand = e.target.checked; store(); }
  else if (e.target.id === "keep") { if (e.target.checked) newKeepId(); else dropContact(); }
});
$("#ed-panel").addEventListener("change", async e => {
  if (e.target.id !== "logo-file" || !e.target.files[0]) return;
  try { card.logo = await shrink(e.target.files[0]); store(); marks(); paintPreview(); } catch { toast(t("errLogo")); }
  e.target.value = "";
});
function showShare() { offer = false; sharing = true; countCard(outgoing()); paintEditor(); paintCode(); $("#ed-panel").scrollTop = 0; $("#ed-title").focus(); }
function showOffer() { offer = true; sharing = false; paintEditor(); $("#ed-panel").scrollTop = 0; $("#ed-title").focus(); }
async function restore(form) {
  const button = form.querySelector("button"); button.disabled = true;
  const said = await confirmPurchase({ email: form.email.value });
  button.disabled = false;
  if (said === "ok") { toast(t("ofBack")); showShare(); } else $("#of-say").textContent = t({ none: "ofNone", many: "ofMany" }[said] || "ofErr");
}
$("#ed-panel").addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "of-restore") return restore(e.target);
  const bad = problems();
  FIELDS.forEach(f => { const el = $("#e-" + f); el.toggleAttribute("aria-invalid", !!bad[f]); if (bad[f]) el.setAttribute("aria-invalid", "true"); $("#err-" + f).textContent = bad[f] || ""; });
  const first = Object.keys(bad)[0];
  if (first) { const el = $("#e-" + first); el.closest("details")?.setAttribute("open", ""); return el.focus(); }
  card = clean(card); store(); freely = false; keepContact(card);
  if (hasPremium() || !isPremium(card)) showShare(); else showOffer();
});
$("#ed-panel").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.look) { card.theme = b.dataset.look; store(); marks(); paintPreview(); }
  else if ("color" in b.dataset) { card.accent = b.dataset.color; store(); marks(); paintPreview(); }
  else if (b.id === "logo-drop") { card.logo = ""; store(); marks(); paintPreview(); }
  else if (b.id === "clear") { $("#sure").hidden = false; b.hidden = true; $("#clear-no").focus(); }
  else if (b.id === "clear-no") { $("#sure").hidden = true; $("#clear").hidden = false; }
  else if (b.id === "clear-yes") { card = { ...EMPTY }; store(); dropContact(); paintEditor(); $("#e-name").focus(); }
  else if (b.id === "of-buy") location.href = SHOP.buy;
  else if (b.id === "of-free") { freely = true; showShare(); }
  else if (b.id === "back") { sharing = offer = false; paintEditor(); $("#ed-title").focus(); }
  else if (b.dataset.mode) { qrMode = b.dataset.mode; paintCode(); }
  else if (b.dataset.do) act(b.dataset.do);
  else if (b.dataset.wallet) hasPremium() ? toWallet(b.dataset.wallet, outgoing(), walletId()) : showOffer();
});

async function act(what) {
  const c = outgoing(), link = shareUrl(c, true), code = qrMode === "link" ? shareUrl(c) : vcard(c), file = fileName(c.name);
  if (what === "send") { try { await navigator.share({ title: c.name, url: link }); } catch (err) { if (err.name !== "AbortError") act("copy"); } }
  if (what === "copy") {
    try { await navigator.clipboard.writeText(link); toast(t("copied")); }
    catch { $("#manual").hidden = false; $("#manual-link").value = link; $("#manual-link").select(); }
  }
  if (what === "vcf") { download(file + ".vcf", new Blob([vcard(c, true)], { type: "text/vcard;charset=utf-8" })); toast(t("saved")); }
  if (what === "big") { $("#sq-name").textContent = c.name; $("#sq-code").innerHTML = qrSvg(code); $("#showqr").dataset.theme = c.theme; $("#showqr").showModal(); }
  if (what === "png" || what === "wall") {
    let q; try { q = qrMatrix(code); } catch { return toast(t("errQr")); }
    const canvas = document.createElement("canvas");
    if (what === "png") { canvas.width = canvas.height = 1200; drawQr(canvas.getContext("2d"), q, 0, 0, 1200); }
    else await drawWallpaper(canvas, q, c);
    canvas.toBlob(blob => { download(file + (what === "png" ? "-qr.png" : "-wallpaper.png"), blob); toast(t("saved")); });
  }
}
// Adding the card again after a change replaces the old pass on an iPhone, because the id stays the same.
function walletId() {
  try {
    let id = localStorage.getItem("intro-wallet-id");
    if (!id) localStorage.setItem("intro-wallet-id", id = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join(""));
    return id;
  } catch { return ""; }
}
const toWallet = (kind, c, id) => addToWallet(kind, c, id).catch(() => toast(t("errWallet")));
function download(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

function drawQr(x, q, left, top, size) {
  const n = q.getModuleCount() + 8, cell = Math.floor(size / n), pad = Math.floor((size - cell * (n - 8)) / 2);
  x.fillStyle = "#fff"; x.fillRect(left, top, size, size); x.fillStyle = "#14110f";
  for (let r = 0; r < n - 8; r++) for (let c = 0; c < n - 8; c++) if (q.isDark(r, c)) x.fillRect(left + pad + c * cell, top + pad + r * cell, cell, cell);
}
// The clock covers the top third of a lock screen and the buttons the bottom, so everything sits between them.
async function drawWallpaper(canvas, q, c) {
  canvas.width = 1290; canvas.height = 2796;
  const x = canvas.getContext("2d"), ground = c.accent && c.theme !== "minimal" ? c.accent : GROUND[c.theme], ink = inkOn(ground);
  await document.fonts.load("800 200px 'Sofia Sans Extra Condensed'", c.name);
  await document.fonts.load("600 60px 'Sofia Sans'", c.role);
  x.fillStyle = ground; x.fillRect(0, 0, 1290, 2796);
  x.fillStyle = ink; x.textAlign = "center";
  let size = 230;
  do { x.font = `800 ${size}px 'Sofia Sans Extra Condensed'`; size -= 6; } while (x.measureText(c.name).width > 1070 && size > 60);
  x.fillText(c.name, 645, 1190);
  let small = 62; do { x.font = `600 ${small}px 'Sofia Sans'`; small -= 2; } while (x.measureText(c.role).width > 1000 && small > 28);
  x.fillText(c.role, 645, 1290);
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(255, 1390, 780, 780, 56); x.fill();
  drawQr(x, q, 285, 1420, 720);
  x.fillStyle = ink; x.font = "600 50px 'Sofia Sans'"; x.fillText(t("scanMe"), 645, 2265);
}
// Logos ride inside the share link, so they are kept to a few kilobytes.
async function shrink(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8e6) throw Error("type");
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url; await img.decode();
    for (const side of [160, 120, 88, 64]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      const out = [cv.toDataURL("image/webp", .85), ...(file.type === "image/jpeg" ? [cv.toDataURL("image/jpeg", .82)] : []), cv.toDataURL("image/png")].sort((a, b) => a.length - b.length)[0];
      if (out.length < 9000 || side === 64) return out;
    }
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- what the other person sees ---------- */
function paintProfile() {
  const c = received;
  $("#site").hidden = true; $("#profile").hidden = false; setGround(c.theme);
  document.title = c.name + " | intro.";
  $("#p-card").innerHTML = cardHtml(c);
  $("#p-name").textContent = c.name;
  $("#p-role").textContent = [c.role, c.company].filter(Boolean).join(", ");
  const links = [];
  if (/\d{3}/.test(c.phone)) links.push([t("call"), "tel:" + c.phone.replace(/[^\d+*#]/g, ""), c.phone]);
  if (isEmail(c.email)) links.push([t("mail"), "mailto:" + encodeURIComponent(c.email).replace("%40", "@"), c.email]);
  for (const url of sites(c)) links.push([t("site"), url, webHost(url)]);
  for (const k of ["linkedin", "instagram"]) if (socialUrl(k, c[k])) links.push([t(k), socialUrl(k, c[k]), c[k].replace(/^https?:\/\/(www\.)?[^/]+\/(in\/)?/i, "")]);
  $("#p-links").innerHTML = links.map(([label, href, text]) => `<a href="${esc(href)}" ${/^http/.test(href) ? 'target="_blank" rel="noopener noreferrer"' : ""}><b>${label}</b><span>${esc(text)}</span></a>`).join("");
  $("#p-wallet").innerHTML = isPremium(c) ? walletHtml() : "";
  $("#p-brand").hidden = !c.brand;
}
$("#p-save").addEventListener("click", () => { download(fileName(received.name) + ".vcf", new Blob([vcard(received, true)], { type: "text/vcard;charset=utf-8" })); });

$("#p-wallet").addEventListener("click", e => { const b = e.target.closest("[data-wallet]"); if (b) toWallet(b.dataset.wallet, received); });

/* ---------- wiring ---------- */
$("#quick").addEventListener("input", e => { card[e.target.name] = e.target.value; store(); paintLanding(); });
$("#quick").addEventListener("submit", e => { e.preventDefault(); openEditor(); });
$("#hero-swatches").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pickLanding(b.dataset.theme); });
$("#wall").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (b) openEditor(b.dataset.pick); });
document.addEventListener("click", e => {
  const open = e.target.closest("[data-open]"), close = e.target.closest("[data-close]");
  if (open) openEditor(open.dataset.open);
  if (close) closeAll(close);
  if (e.target.closest("[data-lang]")) { lang = lang === "bg" ? "en" : "bg"; try { localStorage.setItem("intro-language", lang); } catch {} applyLanguage(); if (sharing && $("#editor").open) paintCode(); }
});
$("#editor").addEventListener("close", () => { document.body.classList.remove("locked"); landing = card.theme; setGround(landing); $("#q-name").value = card.name; $("#q-role").value = card.role; paintHero(); paintWall(); });
document.addEventListener("click", e => {
  if (e.target.closest("[data-privacy]")) $("#privacy").showModal();
  const answer = e.target.closest("[data-clarity]"); if (answer) answerClarity(answer.dataset.clarity === "yes");
});
$("#clarity-on").addEventListener("change", e => answerClarity(e.target.checked));
document.addEventListener("click", e => { if (e.target.closest("[data-terms]")) $("#terms").showModal(); });
$$("#showqr,#privacy,#terms").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
addEventListener("hashchange", () => { if (/^#(c|card)=/.test(location.hash) || received) location.reload(); });

if (matchMedia("(hover:hover)").matches && !calm.matches) {
  const stage = $(".stage"), tilt = $("#hero-card");
  stage.addEventListener("pointermove", e => { const r = stage.getBoundingClientRect(); tilt.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -12 + "deg"); tilt.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 16 + "deg"); });
  stage.addEventListener("pointerleave", () => { tilt.style.setProperty("--rx", "0deg"); tilt.style.setProperty("--ry", "0deg"); });
}
refreshMotion = startMotion($("#how"), calm.matches);
// The keys are pressed one by one when the comparison comes into view.
new IntersectionObserver((seen, watch) => { if (seen.some(x => x.isIntersecting)) { $("#try").classList.add("run"); watch.disconnect(); } }, { threshold: .4 }).observe($("#cmp-keys"));
$("#q-name").value = card.name; $("#q-role").value = card.role;
setGround(landing); applyLanguage();
paintClarity(); startClarity();
if (brokenLink) toast(t("badLink"));
// Back from Stripe: the address holds the id of the purchase.
const bought = new URLSearchParams(location.search).get("paid");
if (bought && SHOP.buy) (async () => {
  const said = bought === paidId ? "ok" : await confirmPurchase({ session: bought });
  if (said !== "ok") { openEditor(); showOffer(); $(".more").open = true; $("#of-say").textContent = t({ none: "ofNone", many: "ofMany" }[said] || "ofErr"); return; }
  history.replaceState(null, "", location.pathname);
  paintClarity(); startClarity();
  openEditor(); if (card.name.trim()) showShare();
  toast(t("ofThanks"));
})();
document.documentElement.classList.add("ready");

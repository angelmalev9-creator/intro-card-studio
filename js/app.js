"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const GROUND = { orbit: "#ff5f38", night: "#d4d6d0", blue: "#bfd0ff", paper: "#ffbfd2", mint: "#123f30", minimal: "#ececea" };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- state ---------- */
let card = { ...EMPTY }, sharing = false, qrMode = "link", landing = "orbit";
try {
  const saved = JSON.parse(localStorage.getItem("intro-card") || "null");
  if (saved && typeof saved === "object") for (const k in EMPTY) if (typeof saved[k] === typeof EMPTY[k]) card[k] = saved[k];
  if (!THEMES.includes(card.theme)) card.theme = "orbit";
} catch {}
landing = card.theme;
let received = null, brokenLink = false;
try { received = decodeHash(location.hash); } catch { brokenLink = true; }

function store() { try { localStorage.setItem("intro-card", JSON.stringify(card)); } catch {} }
const clean = c => { const o = { ...c }; FIELDS.forEach(f => o[f] = o[f].trim()); return o; };
let toastTimer;
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 3000); }
function setGround(theme) { document.documentElement.dataset.theme = theme; $("meta[name=theme-color]").content = GROUND[theme]; }

/* ---------- landing ---------- */
const sample = () => ({ ...EMPTY, name: t("ph").name, role: t("ph").role, company: t("ph").company, phone: t("ph").phone, email: t("ph").email, website: t("ph").website });
// What the landing cards show: the visitor's own details as soon as there is a name.
const shown = theme => ({ ...(card.name.trim() ? clean(card) : { ...sample(), role: card.role.trim() || t("ph").role }), theme, accent: "" });

function paintHero() {
  const c = shown(landing);
  // Fewer details here keep the code coarse enough to scan straight off a screen.
  $("#hero-card").innerHTML = cardHtml(c, { qr: qrSvg(vcard({ ...EMPTY, name: c.name, phone: c.phone, email: c.email })) });
  $("#ph-face").textContent = initials(c.name);
  $("#ph-name").textContent = c.name;
  $("#ph-role").textContent = c.role;
  $$("#hero-swatches button").forEach(b => b.setAttribute("aria-pressed", b.dataset.theme === landing));
}
function paintWall() {
  $("#wall").innerHTML = THEMES.map(th => `<button type="button" class="tile g-${th}" data-pick="${th}">${cardHtml(shown(th), { tag: "span" })}<span class="tile-name"><b>${THEME_NAMES[th]}</b><span>${t("styleSay")[th]}</span></span><span class="tile-go">${t("useStyle")}</span></button>`).join("");
}
let wallTimer;
function paintLanding() { paintHero(); clearTimeout(wallTimer); wallTimer = setTimeout(paintWall, 150); }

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
  $$("[data-list]").forEach(el => el.innerHTML = t(el.dataset.list).map(x => `<li>${esc(x)}</li>`).join(""));
  $$("[data-lang]").forEach(el => { el.textContent = lang === "bg" ? "EN" : "БГ"; el.setAttribute("aria-label", t("otherLang")); });
  $("#vs").innerHTML = `<div role="row" class="vs-top"><span role="columnheader"></span><b role="columnheader">${t("oldWay")}</b><b role="columnheader">${t("newWay")}</b></div>` +
    t("vs").map(([when, old, now]) => `<div role="row"><h3 role="rowheader">${when}</h3><p role="cell" class="was" data-l="${t("oldWay")}"><span>${old}</span></p><p role="cell" class="now" data-l="${t("newWay")}">${now}</p></div>`).join("");
  $("#faq").innerHTML = t("faq").map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("");
  $("#hero-swatches").innerHTML = THEMES.map(th => `<button type="button" class="sw-${th}" data-theme="${th}"><i></i>${THEME_NAMES[th]}</button>`).join("");
  $$("[data-demo-qr]").forEach(el => el.innerHTML = qrSvg(vcard(sample())));
  $("#race-card").innerHTML = cardHtml({ ...EMPTY, name: t("pName"), role: t("pRole"), theme: "blue" }, { qr: qrSvg(vcard(RACE())) });
  resetRace(); paintHero(); paintWall();
  if ($("#editor").open) paintEditor();
  if (received) paintProfile();
}

/* ---------- old way against new way ---------- */
const RACE = () => ({ ...EMPTY, name: t("pName"), role: t("pRole"), phone: "0888 555 014", email: "k.petrov@example.com" });
const race = { old: 0, neu: 0, oldFrom: 0, newFrom: 0, step: 0, quit: false, tick: 0 };
const squash = s => s.toLowerCase().replace(/\s+/g, " ").trim();
const checks = {
  "#o-name": v => squash(v) === squash(t("pName")),
  "#o-phone": v => v.replace(/\D/g, "").replace(/^(00)?359/, "0") === "0888555014",
  "#o-email": v => squash(v) === "k.petrov@example.com"
};
function resetRace() {
  Object.assign(race, { old: 0, neu: 0, oldFrom: 0, newFrom: 0, step: 0, quit: false });
  clearInterval(race.tick); race.tick = 0;
  for (const id in checks) { const el = $(id); el.value = ""; el.disabled = false; el.classList.remove("ok"); }
  $("#t-old").textContent = $("#t-new").textContent = "0.0";
  $("#old-msg").textContent = t("oldStart"); $("#new-msg").textContent = t("newStart");
  $("#give-up").hidden = false; $("#sheet").hidden = true; $("#verdict").hidden = true;
  $("#new-btn").disabled = false; $("#new-btn").textContent = t("scanBtn"); $("#scan").className = "scan";
}
function runClock() {
  race.tick ||= setInterval(() => {
    const now = performance.now();
    if (race.oldFrom && !race.old && !race.quit) $("#t-old").textContent = ((now - race.oldFrom) / 1000).toFixed(1);
    if (race.newFrom && !race.neu) $("#t-new").textContent = ((now - race.newFrom) / 1000).toFixed(1);
  }, 100);
}
function endOld(quit) {
  if (race.old || race.quit) return;
  race.quit = quit;
  if (!quit) { race.old = Math.max(.1, (performance.now() - race.oldFrom) / 1000); $("#t-old").textContent = race.old.toFixed(1); }
  for (const id in checks) $(id).disabled = true;
  $("#old-msg").textContent = t(quit ? "oldQuit" : "oldDone"); $("#give-up").hidden = true;
  verdict();
  if (!race.neu) $("#new-btn").focus({ preventScroll: true });
}
function verdict() {
  if (!race.neu || !(race.old || race.quit)) return;
  clearInterval(race.tick); race.tick = 0;
  $("#v-text").textContent = race.quit ? t("vQuit")(race.neu.toFixed(1)) : t("vBoth")(race.old.toFixed(1), race.neu.toFixed(1));
  const most = Math.max(race.old, race.neu);
  $("#verdict .bars").hidden = race.quit;
  $("#b-old").style.width = race.old / most * 100 + "%"; $("#b-new").style.width = Math.max(1, race.neu / most * 100) + "%";
  $("#verdict").hidden = false;
  $("#verdict").scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
}
$("#old-form").addEventListener("input", e => {
  if (!race.oldFrom) { race.oldFrom = performance.now(); runClock(); }
  e.target.classList.toggle("ok", checks["#" + e.target.id](e.target.value));
  if (Object.entries(checks).every(([id, ok]) => ok($(id).value))) endOld(false);
});
$("#old-form").addEventListener("submit", e => e.preventDefault());
$("#give-up").addEventListener("click", () => endOld(true));
$("#new-btn").addEventListener("click", () => {
  if (race.step === 0) {
    race.step = 1; race.newFrom = performance.now(); runClock();
    $("#scan").classList.add("hit"); $("#sheet").hidden = false; $("#new-btn").textContent = t("saveBtn");
  } else if (race.step === 1) {
    race.step = 2; race.neu = Math.max(.1, (performance.now() - race.newFrom) / 1000);
    $("#t-new").textContent = race.neu.toFixed(1); $("#new-msg").textContent = t("newDone");
    $("#scan").classList.add("kept"); $("#new-btn").disabled = true; verdict();
  }
});
$("#again").addEventListener("click", () => { resetRace(); $("#try").scrollIntoView(); });

/* ---------- editor ---------- */
const TYPES = { email: ["email", "email"], phone: ["tel", "tel"], website: ["url", "url"], name: ["text", "name"], role: ["text", "organization-title"], company: ["text", "organization"], linkedin: ["text", "off"], instagram: ["text", "off"] };
const fieldHtml = f => `<label class="f f-${f}" for="e-${f}"><span>${t(f)}</span><input id="e-${f}" data-f="${f}" type="${TYPES[f][0] === "url" ? "text" : TYPES[f][0]}" inputmode="${TYPES[f][0]}" autocomplete="${TYPES[f][1]}" maxlength="${LIMITS[f]}" placeholder="${esc(t("ph")[f])}" value="${esc(card[f])}" aria-describedby="err-${f}"><small class="err" id="err-${f}" role="alert"></small></label>`;
const COLORS = ["#ff5f38", "#e11d48", "#ffd12e", "#0a7d55", "#1f3dff", "#14110f"];

function openEditor(theme) {
  if (theme) { card.theme = theme; card.accent = ""; store(); }
  sharing = false; paintEditor(); $("#editor").showModal(); document.body.classList.add("locked");
  $("#ed-panel").scrollTop = 0;
  if (matchMedia("(hover:hover)").matches) $(card.name ? "#ed-title" : "#e-name").focus();
}
function paintPreview() {
  const c = clean(card), text = sharing && qrMode === "offline" ? vcard(c) : sharing ? shareUrl(c) : vcard({ ...c, name: c.name || t("ph").name });
  $("#ed-card").innerHTML = cardHtml(c, { qr: qrSvg(text), empty: { name: t("yourName"), role: t("role") } });
  $("#ed-hint").textContent = t("edHint");
  $("#editor").dataset.theme = card.theme; setGround(card.theme);
}
function paintEditor() {
  const panel = $("#ed-panel");
  $("#editor").classList.toggle("sharing", sharing);
  panel.innerHTML = sharing ? shareHtml() : `<h2 id="ed-title" tabindex="-1">${t("edTitle")}</h2><p class="sub">${t("edLead")}</p>
<form id="ed-form" novalidate><div class="fields">${["name", "role", "company", "phone", "email", "website"].map(fieldHtml).join("")}</div>
<details class="more" ${card.linkedin || card.instagram ? "open" : ""}><summary>${t("moreLinks")}</summary><div class="fields">${["linkedin", "instagram"].map(fieldHtml).join("")}</div></details>
<fieldset><legend>${t("look")}</legend><div class="picks">${THEMES.map(th => `<button type="button" class="sw-${th}" data-look="${th}" aria-pressed="${card.theme === th}"><i></i>${THEME_NAMES[th]}</button>`).join("")}</div></fieldset>
<fieldset id="colors"><legend>${t("color")}</legend><div class="dots"><button type="button" class="dot auto" data-color="" aria-label="${t("colorAuto")}" title="${t("colorAuto")}"></button>${COLORS.map(c => `<button type="button" class="dot" style="--c:${c}" data-color="${c}" aria-label="${c}"></button>`).join("")}<label class="dot own" title="${t("colorOwn")}"><input type="color" id="own" aria-label="${t("colorOwn")}" value="${card.accent || "#ff5f38"}"></label></div></fieldset>
<fieldset><legend>${t("logo")}</legend><div class="logo-row"><label class="btn line"><input type="file" id="logo-file" accept="image/png,image/jpeg,image/webp">${t("addLogo")}</label><button type="button" class="link" id="logo-drop">${t("dropLogo")}</button></div></fieldset>
<label class="switch"><input type="checkbox" id="brand" ${card.brand ? "checked" : ""}><span>${t("brandOn")}</span></label>
<button type="button" class="link clear" id="clear">${t("start")}</button><div id="sure" class="sure" hidden><span>${t("startSure")}</span><button type="button" class="link" id="clear-yes">${t("yesClear")}</button><button type="button" class="link" id="clear-no">${t("no")}</button></div>
<div class="dock"><button class="btn dark big">${t("ready")}</button></div></form>`;
  marks(); paintPreview();
}
function marks() {
  if (sharing) return;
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
<label class="manual" id="manual" hidden><span>${t("copyFail")}</span><input id="manual-link" readonly></label>
${card.logo ? `<p class="fine">${t("logoNote")}</p>` : ""}
<div class="share-end"><a class="link" id="open-as" target="_blank" rel="noopener">${t("open")}</a><button type="button" class="link" id="back">${t("back")}</button></div>`;
}
function paintCode() {
  const c = clean(card), svg = qrSvg(qrMode === "link" ? shareUrl(c) : vcard(c));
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
  if (c.website && !webUrl(c.website)) out.website = t("errWeb");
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
});
$("#ed-panel").addEventListener("change", async e => {
  if (e.target.id !== "logo-file" || !e.target.files[0]) return;
  try { card.logo = await shrink(e.target.files[0]); store(); marks(); paintPreview(); } catch { toast(t("errLogo")); }
  e.target.value = "";
});
$("#ed-panel").addEventListener("submit", e => {
  e.preventDefault();
  const bad = problems();
  FIELDS.forEach(f => { const el = $("#e-" + f); el.toggleAttribute("aria-invalid", !!bad[f]); if (bad[f]) el.setAttribute("aria-invalid", "true"); $("#err-" + f).textContent = bad[f] || ""; });
  const first = Object.keys(bad)[0];
  if (first) return $("#e-" + first).focus();
  card = clean(card); store(); sharing = true; paintEditor(); paintCode(); $("#ed-panel").scrollTop = 0; $("#ed-title").focus();
});
$("#ed-panel").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.look) { card.theme = b.dataset.look; store(); marks(); paintPreview(); }
  else if ("color" in b.dataset) { card.accent = b.dataset.color; store(); marks(); paintPreview(); }
  else if (b.id === "logo-drop") { card.logo = ""; store(); marks(); paintPreview(); }
  else if (b.id === "clear") { $("#sure").hidden = false; b.hidden = true; $("#clear-no").focus(); }
  else if (b.id === "clear-no") { $("#sure").hidden = true; $("#clear").hidden = false; }
  else if (b.id === "clear-yes") { card = { ...EMPTY }; store(); paintEditor(); $("#e-name").focus(); }
  else if (b.id === "back") { sharing = false; paintEditor(); $("#ed-title").focus(); }
  else if (b.dataset.mode) { qrMode = b.dataset.mode; paintCode(); }
  else if (b.dataset.do) act(b.dataset.do);
});

async function act(what) {
  const c = clean(card), link = shareUrl(c, true), code = qrMode === "link" ? shareUrl(c) : vcard(c), file = fileName(c.name);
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
function download(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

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
  if (webUrl(c.website)) links.push([t("site"), webUrl(c.website), webHost(c.website)]);
  for (const k of ["linkedin", "instagram"]) if (socialUrl(k, c[k])) links.push([t(k), socialUrl(k, c[k]), c[k].replace(/^https?:\/\/(www\.)?[^/]+\/(in\/)?/i, "")]);
  $("#p-links").innerHTML = links.map(([label, href, text]) => `<a href="${esc(href)}" ${/^http/.test(href) ? 'target="_blank" rel="noopener noreferrer"' : ""}><b>${label}</b><span>${esc(text)}</span></a>`).join("");
  $("#p-brand").hidden = !c.brand;
}
$("#p-save").addEventListener("click", () => { download(fileName(received.name) + ".vcf", new Blob([vcard(received, true)], { type: "text/vcard;charset=utf-8" })); });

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
$("#privacy-open").addEventListener("click", () => $("#privacy").showModal());
$$("#showqr,#privacy").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
addEventListener("hashchange", () => { if (/^#(c|card)=/.test(location.hash) || received) location.reload(); });

if (matchMedia("(hover:hover)").matches && !calm.matches) {
  const stage = $(".stage"), tilt = $("#hero-card");
  stage.addEventListener("pointermove", e => { const r = stage.getBoundingClientRect(); tilt.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -12 + "deg"); tilt.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 16 + "deg"); });
  stage.addEventListener("pointerleave", () => { tilt.style.setProperty("--rx", "0deg"); tilt.style.setProperty("--ry", "0deg"); });
}
$("#q-name").value = card.name; $("#q-role").value = card.role;
setGround(landing); applyLanguage();
if (brokenLink) toast(t("badLink"));

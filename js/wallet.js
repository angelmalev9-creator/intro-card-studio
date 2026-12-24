// Apple and Google Wallet. The buttons stay hidden until the signing server is set up: see README.
"use strict";
const WALLET = { url: "", apple: false, google: false };

const onApple = /iPhone|Macintosh/.test(navigator.userAgent || ""), onAndroid = /Android/.test(navigator.userAgent || "");
const walletKinds = () => ["apple", "google"].filter(k => WALLET.url && WALLET[k] && !(k === "apple" ? onAndroid : onApple));
const walletHtml = () => walletKinds().map(k => `<button type="button" class="btn line" data-wallet="${k}">${t(k + "Wallet")}</button>`).join("");

const WALLET_LOOK = { orbit: ["#ffffff", "#14110f", "#ff5f38"], night: ["#141414", "#e7e3da", "#2b2b2a"], blue: ["#1f3dff", "#ffffff", "#ffffff24"], paper: ["#fffdf8", "#a40f3a", "#a40f3a"], mint: ["#def07f", "#0c3325", "#1d6b45"], minimal: ["#ffffff", "#14110f", "#14110f"] };
const NAME_FONT = { orbit: "850 $ 'Sofia Sans Extra Condensed'", blue: "850 $ 'Sofia Sans Extra Condensed'", mint: "850 $ 'Sofia Sans Extra Condensed'", night: "560 $ 'Sofia Sans'", minimal: "700 $ 'Sofia Sans'", paper: "italic 640 $ 'Playfair Display'" };

// The picture across the pass: the design of the card with the name on it. Without a name it is only the design.
async function drawStrip(canvas, c, w, h) {
  canvas.width = w; canvas.height = h;
  const x = canvas.getContext("2d"), pad = h * .13, loud = /orbit|blue/.test(c.theme);
  let [ground, ink, art] = WALLET_LOOK[c.theme];
  if (isHex(c.accent) && c.theme !== "minimal") {
    if (c.theme === "blue") { ground = c.accent; ink = inkOn(ground); art = ink + "24"; }
    else if (c.theme === "night") ink = c.accent;
    else { art = c.accent; if (c.theme === "paper") ink = c.accent; }
  }
  x.fillStyle = ground; x.fillRect(0, 0, w, h);
  x.fillStyle = x.strokeStyle = art;
  const disc = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); };
  const leaf = (left, top, s) => { x.beginPath(); x.moveTo(left, top); x.arcTo(left + s, top, left + s, top + s, s); x.lineTo(left + s, top + s); x.arcTo(left, top + s, left, top, s); x.fill(); };
  if (c.theme === "orbit") { disc(w * .92, h * .82, h * .72); x.fill(); }
  if (c.theme === "night") { x.lineWidth = h * .009; for (let r = h * .08; r < h * 1.7; r += h * .085) { disc(w * 1.02, h * 1.15, r); x.stroke(); } }
  if (c.theme === "blue") { x.beginPath(); x.moveTo(w * .72, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w * .62, h); x.fill(); }
  if (c.theme === "paper") { x.lineWidth = h * .016; x.strokeRect(h * .05, h * .05, w - h * .1, h * .9); x.lineWidth = h * .006; x.strokeRect(h * .08, h * .08, w - h * .16, h * .84); }
  if (c.theme === "mint") { leaf(w - h * .78, h * .3, h * .86); x.globalAlpha = .28; leaf(w - h * 1.12, -h * .14, h * .42); x.globalAlpha = 1; }
  if (c.theme === "minimal") x.fillRect(0, 0, w, h * .035);
  if (!c.name) return;

  const name = loud || c.theme === "mint" ? (loud ? c.name.toUpperCase() : c.name) : c.name, words = name.split(/\s+/), font = s => NAME_FONT[c.theme].replace("$", s + "px");
  await document.fonts.load(font(100), name); if (c.role) await document.fonts.load("600 40px 'Sofia Sans'", c.role);
  const room = w * (c.theme === "minimal" ? .88 : .66), left = c.theme === "paper" ? pad * 1.5 : pad, floor = h - (c.theme === "paper" ? pad * 1.35 : pad);
  const low = c.role ? h * .15 : 0, widest = lines => { x.font = font(100); return Math.max(...lines.map(l => x.measureText(l).width)) / 100; };
  // One line or two, whichever lets the name be larger.
  let lines = [name], size = 0;
  for (let cut = 0; cut < words.length; cut++) {
    const split = cut ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [name], tall = floor - pad - low;
    const s = Math.min(room / widest(split), tall / (split.length * .92), h * .46);
    if (s > size) { size = s; lines = split; }
  }
  x.fillStyle = ink; x.textBaseline = "alphabetic"; x.font = font(Math.floor(size));
  lines.forEach((l, i) => x.fillText(l, left, floor - low - size * .04 - (lines.length - 1 - i) * size * .92));
  if (c.role) {
    let s = h * .1; do { x.font = `600 ${s}px 'Sofia Sans'`; s--; } while (x.measureText(c.role).width > room && s > 18);
    x.fillText(c.role, left, floor);
  }
}
async function logoPng(c) {
  if (!isLogo(c.logo)) return "";
  const img = new Image(); img.src = c.logo; await img.decode();
  const cv = document.createElement("canvas"), k = Math.min(480 / img.naturalWidth, 150 / img.naturalHeight); cv.width = 480; cv.height = 150;
  cv.getContext("2d").drawImage(img, 0, (150 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  return cv.toDataURL("image/png").split(",")[1];
}
// A form and not fetch: iPhone opens the "Add" sheet only when the page itself goes to the pass.
async function addToWallet(kind, c, id = "") {
  const data = { c: encodeCard(c), lang };
  if (kind === "apple") {
    const cv = document.createElement("canvas");
    await drawStrip(cv, c, 1125, 432);
    Object.assign(data, { id, strip: cv.toDataURL("image/png").split(",")[1], logo: await logoPng(c) });
  }
  const form = document.createElement("form");
  form.method = "post"; form.enctype = "multipart/form-data"; form.action = WALLET.url + "/" + kind; form.hidden = true;
  for (const k in data) { const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = data[k]; form.append(i); }
  document.body.append(form); form.submit(); form.remove();
}

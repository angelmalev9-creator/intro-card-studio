// Apple and Google Wallet. The buttons stay hidden until the signing server is set up: see README.
"use strict";
const WALLET = { url: "", apple: false, google: false };

const onApple = /iPhone|Macintosh/.test(navigator.userAgent || ""), onAndroid = /Android/.test(navigator.userAgent || "");
const walletKinds = () => ["apple", "google"].filter(k => WALLET.url && WALLET[k] && !(k === "apple" ? onAndroid : onApple));
const walletHtml = () => walletKinds().map(k => `<button type="button" class="btn line" data-wallet="${k}">${t(k + "Wallet")}</button>`).join("");

const WALLET_LOOK = { orbit: ["#ffffff", "#14110f", "#ff5f38"], night: ["#141414", "#e7e3da", "#2b2b2a"], blue: ["#1f3dff", "#ffffff", "#ffffff24"], paper: ["#fffdf8", "#a40f3a", "#a40f3a"], mint: ["#def07f", "#0c3325", "#1d6b45"], minimal: ["#ffffff", "#14110f", "#14110f"],
  aurum: ["#0e2a20", "#e3c98f", "#e3c98f"], neon: ["#140c18", "#ffffff", "#ff2f9e"], cosmos: ["#3a0d3f", "#ffffff", "#ffb52e"], tide: ["#05373a", "#f0fffb", "#12b5a5"], tempo: ["#5b22e6", "#ffffff", "#d0f957"], echo: ["#ffd12e", "#14110f", "#14110f1f"], flora: ["#ffeadb", "#4b1030", "#ef476f"], prisma: ["#cfd0ff", "#16131f", "#8f7bff"], skyline: ["#ff9a62", "#2a1440", "#ffd45c"], rodina: ["#fbf7ee", "#c3122f", "#c3122f"], atelier: ["#f6f8f4", "#12343a", "#0b6e78"], pop: ["#6fd6ff", "#14110f", "#ff2f62"] };
const NAME_FONT = { orbit: "850 $ 'Sofia Sans Extra Condensed'", blue: "850 $ 'Sofia Sans Extra Condensed'", mint: "850 $ 'Sofia Sans Extra Condensed'", night: "560 $ 'Sofia Sans'", minimal: "700 $ 'Sofia Sans'", paper: "italic 640 $ 'Playfair Display'", neon: "italic 520 $ 'Playfair Display'", flora: "italic 640 $ 'Playfair Display'", aurum: "420 $ 'Sofia Sans Extra Condensed'", tide: "780 $ 'Sofia Sans'", prisma: "800 $ 'Sofia Sans'", atelier: "720 $ 'Sofia Sans'" };
const nameFont = theme => NAME_FONT[theme] || NAME_FONT.orbit;

// A pass cannot move, so the animated designs are drawn at rest. Units are those of the card: 100 wide, 58.8 high, lined up with the right edge.
const paths = html => [...html.matchAll(/ d="([^"]+)"/g)].map(m => new Path2D(m[1]));
const STRIP_ART = {
  aurum(x) { x.lineWidth = .25; paths(ART.aurum).forEach(p => x.stroke(p)); for (const r of [17, 46, 48]) { x.beginPath(); x.arc(100, 74, r, 0, 7); x.stroke(); } },
  neon(x, w) { x.shadowColor = x.fillStyle; x.shadowBlur = 40; x.lineWidth = .8; for (const _ of range(3)) { x.beginPath(); x.roundRect(103 - w, 3, w - 6, 52.8, 4); x.stroke(); } x.shadowBlur = 0; },
  cosmos(x) { x.beginPath(); x.arc(83, 42.3, 9.5, 0, 7); x.fill(); x.lineWidth = .3; for (const [r, a, size, color] of [[20, 3.9, 2.3, "#ff7a9c"], [28.5, 4.6, 3.2, "#9fdcff"], [37, 3.5, 1.7, x.fillStyle]]) { x.strokeStyle = "#ffffff3d"; x.beginPath(); x.arc(83, 42.3, r, 0, 7); x.stroke(); x.fillStyle = color; x.beginPath(); x.arc(83 + r * Math.cos(a), 42.3 + r * Math.sin(a), size, 0, 7); x.fill(); } },
  tide(x) { const [p] = paths(ART.tide); for (const [alpha, down] of [[.48, 25], [.3, 36], [.3, 45]]) for (const left of [-200, 0]) { x.save(); x.globalAlpha = alpha; x.translate(left - down, down); x.fill(p); x.restore(); } },
  tempo(x) { [14, 19, 13, 27, 34, 22, 40, 29, 21].forEach((tall, i) => { x.fillStyle = [ "#ff6fae", x.strokeStyle, "#ffffff"][i % 3]; x.beginPath(); x.roundRect(48 + i * 5.8, 58.8 - tall, 4.4, tall + 3, 2.2); x.fill(); }); },
  echo(x, w, name) { x.font = "850 15px 'Sofia Sans Extra Condensed'"; x.rotate(-.14); for (const i of range(9)) x.fillText((name.toUpperCase() + " \u2022 ").repeat(40).slice(i * 3, 90 + i * 3), 90 - w, i * 12.5 - 4); },
  flora(x) { for (const [cx, cy, size, alpha] of [[87, 48.3, 47, 1], [43, 1.5, 25, .45]]) { const color = x.fillStyle; x.save(); x.translate(cx, cy); x.scale(size / 100, size / 100); x.globalAlpha = alpha; for (const _ of range(9)) { x.rotate(Math.PI / 4.5); x.beginPath(); x.ellipse(0, -28, 11.5, 21, 0, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = "#ffc83d"; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill(); x.restore(); x.fillStyle = color; } },
  prisma(x, w) { const g = x.createLinearGradient(100 - w, 0, 100, 40); ["#b4f5e4", "#cfd0ff", "#ffc9ee", "#fff0b0", "#b9ecff"].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; x.fillRect(100 - w, 0, w, 58.8); },
  skyline(x, w) { const lit = x.fillStyle, [city, ...windows] = paths(ART.skyline); x.fillStyle = "#2a1440"; x.fillRect(100 - w, 54, w, 5); x.translate(0, 23); x.fill(city); x.fillStyle = lit; windows.forEach(p => x.fill(p)); },
  rodina(x) { const [p] = paths(ART.rodina); x.translate(86, -1); x.scale(.88, .88); x.fill(p); },
  atelier(x, w) { x.lineWidth = .22; x.globalAlpha = .15; x.beginPath(); for (let a = 0; a < w; a += 4) { x.moveTo(100 - a, 0); x.lineTo(100 - a, 58.8); x.moveTo(100 - w, a); x.lineTo(100, a); } x.stroke(); x.globalAlpha = 1; x.lineWidth = .5; x.beginPath(); x.arc(32, 72.8, 52, -Math.PI / 2, 0); x.stroke(); x.strokeRect(80, 28, 4, 40); },
  pop(x) { paths(ART.pop).forEach(p => x.fill(p)); }
};

// The picture across the pass: the design of the card with the name on it. Without a name it is only the design.
async function drawStrip(canvas, c, w, h) {
  canvas.width = w; canvas.height = h;
  const x = canvas.getContext("2d"), pad = h * .13, loud = /orbit|blue|aurum|tempo|echo|pop/.test(c.theme);
  let [ground, ink, art] = WALLET_LOOK[c.theme];
  if (isHex(c.accent) && c.theme !== "minimal") {
    if (c.theme === "blue" || c.theme === "echo") { ground = c.accent; ink = inkOn(ground); art = ink + "24"; }
    else if (c.theme === "night") ink = c.accent;
    else { art = c.accent; if (/paper|rodina/.test(c.theme)) ink = c.accent; }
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
  if (STRIP_ART[c.theme]) { x.save(); x.scale(h / 58.8, h / 58.8); x.translate(w / h * 58.8 - 100, 0); STRIP_ART[c.theme](x, w / h * 58.8, c.name || "intro."); x.restore(); }
  if (!c.name) return;

  const name = loud || c.theme === "mint" ? (loud ? c.name.toUpperCase() : c.name) : c.name, words = name.split(/\s+/), font = s => nameFont(c.theme).replace("$", s + "px");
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

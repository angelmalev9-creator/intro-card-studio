// Card data, encoding and rendering. No page state lives here.
"use strict";

// Share links hold the position in this list: add new designs only at the end.
const THEMES = ["orbit", "night", "blue", "paper", "mint", "minimal", "aurum", "neon", "cosmos", "tide", "tempo", "echo", "flora", "prisma", "skyline", "rodina", "atelier", "pop"];
const ANIMATED = ["aurum", "neon", "cosmos", "tide", "tempo", "echo", "flora", "prisma", "skyline"];
const STILL = THEMES.filter(th => !ANIMATED.includes(th));
const THEME_NAMES = { orbit: "Terra", night: "Obsidian", blue: "Cobalt", paper: "Maison", mint: "Grove", minimal: "Essential", aurum: "Aurum", neon: "Neon", cosmos: "Cosmos", tide: "Tide", tempo: "Tempo", echo: "Echo", flora: "Flora", prisma: "Prisma", skyline: "Skyline", rodina: "Rodina", atelier: "Atelier", pop: "Pop" };
// Also positions in the share link: the first eight come before the design, every later one after it. Add only at the end.
const FIELDS = ["name", "role", "company", "email", "phone", "website", "linkedin", "instagram", "website2"];
const LIMITS = { name: 65, role: 75, company: 65, email: 90, phone: 35, website: 110, linkedin: 90, instagram: 60, website2: 110 };
const EMPTY = { name: "", role: "", company: "", email: "", phone: "", website: "", linkedin: "", instagram: "", website2: "", theme: "orbit", accent: "", logo: "", brand: true };

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");
const isHex = s => /^#[0-9a-f]{6}$/i.test(s || "");
const isLogo = s => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s || "");

function webUrl(s) {
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return /^https?:$/.test(u.protocol) && /^[^,;|]+\.[^,;|]+$/.test(u.hostname) ? u.href : "";
  } catch { return ""; }
}
const webHost = s => { const u = webUrl(s); return u ? new URL(u).hostname.replace(/^www\./, "") : ""; };
const sites = c => [c.website, c.website2].map(webUrl).filter(Boolean);
// "one.com ; two.com" typed in the first field counts as two addresses.
function splitSites(c) {
  const two = c.website2 ? [] : c.website.split(/[\s;,|]+(?:\/\s+)?/).filter(Boolean);
  return two.length === 2 && two.every(webUrl) ? { ...c, website: two[0], website2: two[1] } : c;
}
function socialUrl(kind, s) {
  s = (s || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s) || /^(www\.)?(linkedin|instagram)\.com\//i.test(s)) return webUrl(s);
  const handle = encodeURIComponent(s.replace(/^@/, ""));
  return kind === "linkedin" ? "https://www.linkedin.com/in/" + handle : "https://www.instagram.com/" + handle;
}
const initials = s => String(s || "").trim().split(/\s+/).slice(0, 2).map(p => [...p][0] || "").join("").toUpperCase();

// Black or white, whichever is easier to read on the given colour.
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .2 ? "#14110f" : "#ffffff";
}

/* ---------- contact file ---------- */
const vcEsc = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function vcard(c, withPhoto = false) {
  const parts = c.name.trim().split(/\s+/), family = parts.length > 1 ? parts.pop() : "";
  const lines = ["BEGIN:VCARD", "VERSION:3.0", "N:" + vcEsc(family) + ";" + vcEsc(parts.join(" ")) + ";;;", "FN:" + vcEsc(c.name.trim())];
  if (c.company) lines.push("ORG:" + vcEsc(c.company));
  if (c.role) lines.push("TITLE:" + vcEsc(c.role));
  if (c.phone) lines.push("TEL;TYPE=CELL:" + vcEsc(c.phone));
  if (c.email) lines.push("EMAIL;TYPE=INTERNET:" + vcEsc(c.email));
  for (const u of [...sites(c), socialUrl("linkedin", c.linkedin), socialUrl("instagram", c.instagram)]) if (u) lines.push("URL:" + vcEsc(u));
  if (withPhoto && isLogo(c.logo)) {
    const [, type, data] = c.logo.match(/^data:image\/(\w+);base64,(.+)$/);
    lines.push(("PHOTO;ENCODING=b;TYPE=" + type.toUpperCase() + ":" + data).match(/.{1,72}/g).join("\r\n "));
  }
  return lines.concat("END:VCARD", "").join("\r\n");
}

/* ---------- share link: the whole card travels after the #, nothing is sent to a server ---------- */
const toB64 = str => btoa(Array.from(new TextEncoder().encode(str), b => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0)));

function encodeCard(c, withLogo) {
  const values = [...FIELDS.slice(0, 8).map(f => c[f]), THEMES.indexOf(c.theme), c.accent.replace("#", ""), c.brand ? "" : "0", ...FIELDS.slice(8).map(f => c[f])];
  let out = toB64(values.join("\u001f").replace(/\u001f+$/, ""));
  if (withLogo && isLogo(c.logo)) {
    const [, type, data] = c.logo.match(/^data:image\/(\w+);base64,(.+)$/);
    out += "." + type[0] + data.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  return out;
}
const shareUrl = (c, withLogo) => location.origin + location.pathname.replace(/index\.html$/, "") + "#c=" + encodeCard(c, withLogo);

// Returns null when the address holds no card, and throws when it holds a broken one.
function decodeHash(hash) {
  if (hash.length > 60000) throw Error("too long");
  if (hash.startsWith("#card=")) { // links made by the first version of the site
    const o = JSON.parse(fromB64(hash.slice(6))), v = (k, f) => typeof o[k] === "string" ? o[k].slice(0, LIMITS[f]) : "";
    return check({ ...EMPTY, name: v("n", "name"), role: v("r", "role"), company: v("c", "company"), email: v("e", "email"), phone: v("p", "phone"), website: v("w", "website"), theme: o.t, brand: !o.m });
  }
  if (!hash.startsWith("#c=")) return null;
  const [text, logo] = hash.slice(3).split("."), v = fromB64(text).split("\u001f"), c = { ...EMPTY };
  FIELDS.forEach((f, i) => c[f] = (v[i < 8 ? i : i + 3] || "").slice(0, LIMITS[f]));
  c.theme = THEMES[v[8]];
  c.accent = "#" + (v[9] || "");
  c.brand = v[10] !== "0";
  if (logo) c.logo = "data:image/" + { p: "png", j: "jpeg", w: "webp" }[logo[0]] + ";base64," + logo.slice(1).replace(/-/g, "+").replace(/_/g, "/");
  return check(c);
}
function check(c) {
  if (!c.name.trim()) throw Error("no name");
  if (!THEMES.includes(c.theme)) c.theme = "minimal";
  if (!isHex(c.accent)) c.accent = "";
  if (!isLogo(c.logo)) c.logo = "";
  return c;
}

/* ---------- QR ---------- */
qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s));
function qrMatrix(text) { const q = qrcode(0, text.length > 700 ? "L" : "M"); q.addData(text, "Byte"); q.make(); return q; }
function qrSvg(text) {
  let q;
  try { q = qrMatrix(text); } catch { return ""; }
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
    let w = 1;
    while (c + w < n && q.isDark(r, c + w)) w++;
    d += `M${c} ${r}h${w}v1h-${w}z`;
    c += w;
  }
  // A picture and not live SVG: Clarity records the shapes of an SVG, and this one spells out the contact.
  const code = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path fill="#14110f" d="${d}"/></svg>`;
  return `<img class="code" data-clarity-mask="true" alt="" src="data:image/svg+xml,${encodeURIComponent(code)}">`;
}

/* ---------- card ---------- */
// One word per line, at most three lines: the shortest neighbours share a line in longer names.
function nameLines(name) {
  const lines = name.split(/\s+/);
  while (lines.length > 3) {
    let at = 0;
    for (let i = 1; i < lines.length - 1; i++) if ((lines[i] + lines[i + 1]).length < (lines[at] + lines[at + 1]).length) at = i;
    lines.splice(at, 2, lines[at] + " " + lines[at + 1]);
  }
  return lines;
}
// The longest line decides the size, so that long names never break or run off the card.
function nameSize(lines, max, room, ratio) {
  return Math.min(max, room / (Math.max(...lines.map(w => [...w].length)) * ratio), lines.length > 2 ? max * .66 : max).toFixed(2);
}
const NAME_FIT = { orbit: [17, 62, .43], night: [7.6, 60, .58], blue: [18.5, 64, .43], paper: [11.5, 57, .55], mint: [17, 62, .43], minimal: [8.4, 60, .58],
  aurum: [15, 62, .47], neon: [12, 60, .56], cosmos: [13.5, 60, .43], tide: [10.6, 62, .6], tempo: [14, 60, .43], echo: [18, 64, .43], flora: [12.5, 54, .55], prisma: [10.4, 60, .6], skyline: [14, 60, .43], rodina: [14, 58, .43], atelier: [8.6, 56, .6], pop: [18, 60, .43] };

/* ---------- drawings inside the card, for the designs that need more than a background ---------- */
const range = n => Array.from({ length: n }, (_, i) => i);
const svg = (box, inside, cls = "") => `<svg viewBox="${box}"${cls && ` class="${cls}"`}>${inside}</svg>`;
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`;
const wave = (high, cls) => svg("0 0 200 40", `<path d="M0 ${high}Q25 0 50 ${high}T100 ${high}T150 ${high}T200 ${high}V40H0z"/>`, cls);
const flower = cls => svg("-50 -50 100 100", range(9).map(i => `<ellipse cy="-28" rx="11.5" ry="21" transform="rotate(${i * 40})"/>`).join("") + '<circle r="11"/>', cls);

// Buildings as [left, width, height]. Every window belongs to one of three groups that light up in turn.
const TOWERS = [[0, 11, 9], [11, 9, 12], [20, 13, 7], [33, 8, 11], [41, 12, 8], [53, 9, 12.5], [62, 7, 9], [69, 10, 25], [79, 9, 33], [88, 12, 28]];
function skyline() {
  const lit = ["", "", ""];
  TOWERS.forEach(([x, w, h], n) => { for (let i = 0; i < Math.floor((w - 1.6) / 2.4); i++) for (let j = 0; j < Math.floor((h - 2) / 3); j++) { const g = (i * 5 + j * 3 + n * 7) % 5; if (g < 3) lit[g] += box(+(x + 1.4 + i * 2.4).toFixed(1), +(36 - h + 1.8 + j * 3).toFixed(1), 1.2, 1.6); } });
  return svg("0 0 100 36", `<path d="${TOWERS.map(([x, w, h]) => box(x, 36 - h, w, h)).join("")}"/>` + lit.map((d, i) => `<path class="lit l${i}" d="${d}"/>`).join(""));
}
// One motif of cross-stitch, a quarter of it: the rest is its mirror image.
const STITCH = ["1000001", "0100011", "0010110", "0001100", "1011010", "0110001", "1100011"];
function embroidery() {
  let d = "";
  for (const m of range(5)) for (const y of range(13)) for (const x of range(13)) if (STITCH[Math.min(y, 12 - y)][Math.min(x, 12 - x)] === "1") d += box(x, y + m * 14, .86, .86);
  return svg("0 0 13 69", `<path d="${d}"/>`);
}
function halftone() {
  let d = "";
  for (const row of range(17)) for (const col of range(20)) {
    const x = col * 5 + (row % 2) * 2.5, y = row * 4, r = +Math.min(2.7, (50 - Math.hypot(100 - x, (66 - y) * 1.15)) * .11).toFixed(2);
    if (r > .3) d += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`;
  }
  return svg("0 0 100 58.8", `<path d="${d}"/>`);
}
const ART = {
  aurum: svg("0 0 100 58.8", `<path d="${range(19).map(i => { const a = i * Math.PI / 36; return `M${(100 - 17 * Math.cos(a)).toFixed(1)} ${(74 - 17 * Math.sin(a)).toFixed(1)}L${(100 - 46 * Math.cos(a)).toFixed(1)} ${(74 - 46 * Math.sin(a)).toFixed(1)}`; }).join("")}"/><circle cx="100" cy="74" r="17"/><circle cx="100" cy="74" r="46"/><circle cx="100" cy="74" r="48"/>`) + "<i></i>",
  neon: "<i></i>",
  cosmos: "<i></i><i></i><i></i>",
  tide: wave(8, "w1") + wave(10, "w2") + wave(7, "w3"),
  tempo: range(9).map(i => `<i style="--i:${i}"></i>`).join(""),
  flora: flower("f1") + flower("f2"),
  prisma: "<i></i>",
  skyline: skyline(),
  rodina: embroidery(),
  pop: halftone()
};
// Rows of the person's own name. Each row holds the same text twice, so it can slide by half and start over.
function echoRows(name) {
  const once = (name.toUpperCase() + " \u2022 ").repeat(Math.ceil(30 / (name.length + 3)));
  return range(5).map(() => `<u>${esc(once + once)}</u>`).join("");
}

function cardHtml(c, { qr = "", empty = {}, tag = "div" } = {}) {
  const name = c.name.trim() || empty.name || "", role = c.role || (c.name ? "" : empty.role) || "";
  const lines = nameLines(name);
  const accent = isHex(c.accent) ? `--ac:${c.accent};--on:${inkOn(c.accent)};` : "";
  const contact = [c.phone, c.email, ...new Set(sites(c).map(webHost))].filter(Boolean);
  const mark = isLogo(c.logo) ? `<img src="${esc(c.logo)}" alt="">` : esc(initials(name));
  return `<${tag} data-clarity-mask="true" class="card t-${c.theme}${contact.length > 3 ? " four" : ""}" style="${accent}--fs:${nameSize(lines, ...NAME_FIT[c.theme])}cqw">
<i class="art" aria-hidden="true">${c.theme === "echo" ? echoRows(name) : ART[c.theme] || ""}</i><b class="mark">${mark}</b><span class="co">${esc(c.company)}</span>
<span class="who"><strong>${lines.map(esc).join("<br>")}</strong><em>${esc(role)}</em></span>
<span class="info">${contact.map(x => `<span>${esc(x)}</span>`).join("")}</span>${qr ? `<span class="qr">${qr}</span>` : ""}</${tag}>`;
}

// Plain Latin file names survive every phone and mail client.
const LATIN = Object.fromEntries("а a б b в v г g д d е e ж zh з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х h ц ts ч ch ш sh щ sht ъ a ь y ю yu я ya".split(" ").reduce((o, x, i, a) => i % 2 ? o : [...o, [x, a[i + 1]]], []));
const fileName = s => s.toLowerCase().replace(/[а-я]/g, x => LATIN[x] || "").normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "contact";

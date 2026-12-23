// Card data, encoding and rendering. No page state lives here.
"use strict";

const THEMES = ["orbit", "night", "blue", "paper", "mint", "minimal"];
const THEME_NAMES = { orbit: "Terra", night: "Obsidian", blue: "Cobalt", paper: "Maison", mint: "Grove", minimal: "Essential" };
const FIELDS = ["name", "role", "company", "email", "phone", "website", "linkedin", "instagram"];
const LIMITS = { name: 65, role: 75, company: 65, email: 90, phone: 35, website: 110, linkedin: 90, instagram: 60 };
const EMPTY = { name: "", role: "", company: "", email: "", phone: "", website: "", linkedin: "", instagram: "", theme: "orbit", accent: "", logo: "", brand: true };

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");
const isHex = s => /^#[0-9a-f]{6}$/i.test(s || "");
const isLogo = s => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s || "");

function webUrl(s) {
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : "";
  } catch { return ""; }
}
const webHost = s => { const u = webUrl(s); return u ? new URL(u).hostname.replace(/^www\./, "") : ""; };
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
  for (const u of [webUrl(c.website), socialUrl("linkedin", c.linkedin), socialUrl("instagram", c.instagram)]) if (u) lines.push("URL:" + vcEsc(u));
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
  const values = [...FIELDS.map(f => c[f]), THEMES.indexOf(c.theme), c.accent.replace("#", ""), c.brand ? "" : "0"];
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
  FIELDS.forEach((f, i) => c[f] = (v[i] || "").slice(0, LIMITS[f]));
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
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path fill="#14110f" d="${d}"/></svg>`;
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
const NAME_FIT = { orbit: [17, 62, .43], night: [7.6, 60, .58], blue: [18.5, 64, .43], paper: [11.5, 57, .55], mint: [17, 62, .43], minimal: [8.4, 60, .58] };

function cardHtml(c, { qr = "", empty = {}, tag = "div" } = {}) {
  const name = c.name.trim() || empty.name || "", role = c.role || (c.name ? "" : empty.role) || "";
  const lines = nameLines(name);
  const accent = isHex(c.accent) ? `--ac:${c.accent};--on:${inkOn(c.accent)};` : "";
  const contact = [c.phone, c.email, webHost(c.website)].filter(Boolean).slice(0, 3);
  const mark = isLogo(c.logo) ? `<img src="${esc(c.logo)}" alt="">` : esc(initials(name));
  return `<${tag} class="card t-${c.theme}" style="${accent}--fs:${nameSize(lines, ...NAME_FIT[c.theme])}cqw">
<i class="art"></i><b class="mark">${mark}</b><span class="co">${esc(c.company)}</span>
<span class="who"><strong>${lines.map(esc).join("<br>")}</strong><em>${esc(role)}</em></span>
<span class="info">${contact.map(x => `<span>${esc(x)}</span>`).join("")}</span>${qr ? `<span class="qr">${qr}</span>` : ""}</${tag}>`;
}

// Plain Latin file names survive every phone and mail client.
const LATIN = Object.fromEntries("а a б b в v г g д d е e ж zh з z и i й y к k л l м m н n о o п p р r с s т t у u ф f х h ц ts ч ch ш sh щ sht ъ a ь y ю yu я ya".split(" ").reduce((o, x, i, a) => i % 2 ? o : [...o, [x, a[i + 1]]], []));
const fileName = s => s.toLowerCase().replace(/[а-я]/g, x => LATIN[x] || "").normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "contact";

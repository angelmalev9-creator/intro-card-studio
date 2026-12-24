// Builds and signs the passes. Works the same in Deno and in Node, so it can be tested without a server.
import forge from "node-forge";
import { zipSync, strToU8 } from "fflate";
import { ICONS } from "./icons.mjs";

export const SITE = "https://angelmalev9-creator.github.io/intro-card-studio/";
// Same order as FIELDS and THEMES in js/card.js: this is the format of the share link.
const FIELDS = ["name", "role", "company", "email", "phone", "website", "linkedin", "instagram", "website2"];
const THEMES = ["orbit", "night", "blue", "paper", "mint", "minimal", "aurum", "neon", "cosmos", "tide", "tempo", "echo", "flora", "prisma", "skyline", "rodina", "atelier", "pop"];
// Background, text and label colour. "ac" is the colour that the person picked, or the one the design comes with.
const LOOK = {
  orbit: ["ac", "", "", "#ff5f38"], night: ["#141414", "#f4f2ec", "#bdb9b0", "#e7e3da"], blue: ["ac", "", "", "#1f3dff"],
  paper: ["#fffdf8", "ac", "#4a1522", "#a40f3a"], mint: ["#123f30", "#ffffff", "#def07f", "#1d6b45"], minimal: ["#ffffff", "#14110f", "#5b5752", "#14110f"],
  aurum: ["#0e2a20", "#efe6cf", "#dec08a", "#c8922b"], neon: ["#140c18", "#ffffff", "#ff9ad2", "#ff2f9e"], cosmos: ["#3a0d3f", "#ffffff", "#ffc163", "#ffb52e"], tide: ["#05373a", "#f0fffb", "#93e2d5", "#12b5a5"],
  tempo: ["#5b22e6", "#ffffff", "#d0f957", "#d0f957"], echo: ["ac", "", "", "#ffd12e"], flora: ["#ffeadb", "#4b1030", "#4b1030", "#ef476f"], prisma: ["#cfd0ff", "#16131f", "#16131f", "#8f7bff"],
  skyline: ["#ff9a62", "#2a1440", "#2a1440", "#ffd45c"], rodina: ["#fbf7ee", "#1c1512", "#5b5752", "#c3122f"], atelier: ["#f6f8f4", "#12343a", "#12343a", "#0b6e78"], pop: ["#6fd6ff", "#14110f", "#14110f", "#ff2f62"]
};
const SAY = {
  bg: { phone: "Телефон", email: "Имейл", role: "Дейност", company: "Фирма", website: "Уебсайт", website2: "Втори уебсайт", linkedin: "LinkedIn", instagram: "Instagram", open: "Отвори визитката", scan: "Сканирай ме", card: "Визитка" },
  en: { phone: "Phone", email: "Email", role: "Role", company: "Company", website: "Website", website2: "Second website", linkedin: "LinkedIn", instagram: "Instagram", open: "Open the card", scan: "Scan me", card: "Business card" }
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const css = hex => `rgb(${rgb(hex).join(", ")})`;
function inkOn(hex) {
  const [r, g, b] = rgb(hex).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .2 ? "#14110f" : "#ffffff";
}
function look(card) {
  const [bg, ink, label, own] = LOOK[card.theme], ac = card.accent || own;
  const back = bg === "ac" ? ac : bg;
  return { bg: back, ink: ink === "ac" ? ac : ink || inkOn(back), label: label || inkOn(back) };
}

const b64url = s => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const utf8 = s => String.fromCharCode(...new TextEncoder().encode(s));
const sha1 = bytes => { const h = forge.md.sha1.create(); h.update(forge.util.binary.raw.encode(bytes)); return h.digest().toHex(); };

// The address of the card is always built here, so a pass can only ever open our own site.
export function readCard(c) {
  if (!/^[\w-]{4,2200}$/.test(c)) return null;
  let v;
  try { v = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(c.replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0))).split("\u001f"); } catch { return null; }
  const card = Object.fromEntries(FIELDS.map((f, i) => [f, (v[i < 8 ? i : i + 3] || "").trim().slice(0, 110)]));
  if (!card.name) return null;
  card.theme = THEMES[v[8]] || "minimal";
  card.accent = /^[0-9a-f]{6}$/i.test(v[9] || "") && card.theme !== "minimal" ? "#" + v[9] : "";
  card.url = SITE + "#c=" + c;
  card.hash = sha1(strToU8(c));
  return card;
}

const bytes = b64 => Uint8Array.from(atob(b64), x => x.charCodeAt(0));
export function isPng(b64, w, h) {
  if (b64.length > 8e5 || !/^iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(b64)) return false;
  const d = new DataView(bytes(b64.slice(0, 32)).buffer);
  return d.getUint32(16) === w && d.getUint32(20) === h;
}

/* ---------- keys ---------- */
export async function newKey() {
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const der = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  return "-----BEGIN PRIVATE KEY-----\n" + btoa(String.fromCharCode(...der)).match(/.{1,64}/g).join("\n") + "\n-----END PRIVATE KEY-----\n";
}
const publicOf = key => forge.pki.setRsaPublicKey(key.n, key.e);
export function csr(pem) {
  const key = forge.pki.privateKeyFromPem(pem), req = forge.pki.createCertificationRequest();
  req.publicKey = publicOf(key);
  req.setSubject([{ name: "commonName", value: "intro wallet" }, { name: "countryName", value: "BG" }]);
  req.sign(key, forge.md.sha256.create());
  return forge.pki.certificationRequestToPem(req);
}
export function selfSigned(pem) {
  const key = forge.pki.privateKeyFromPem(pem), cert = forge.pki.createCertificate(), who = [{ name: "commonName", value: "unused" }];
  cert.publicKey = publicOf(key); cert.serialNumber = "01";
  cert.validity.notBefore = new Date(); cert.validity.notAfter = new Date(Date.now() + 10 * 365 * 864e5);
  cert.setSubject(who); cert.setIssuer(who); cert.sign(key, forge.md.sha256.create());
  return forge.pki.certificateToPem(cert);
}

/* ---------- Apple ---------- */
export function applePass(card, row, { strip, logo, id, lang }) {
  const say = SAY[lang], { bg, ink, label } = look(card), cert = forge.pki.certificateFromPem(row.cert);
  // The certificate itself names the pass type and the team, so nothing has to be typed by hand.
  const subject = (type, name) => { const a = cert.subject.attributes.find(a => a.type === type); if (!a) throw Error("Certificate has no " + name); return a.value; };
  const field = key => ({ key, label: say[key], value: card[key] });
  const some = keys => keys.filter(k => card[k]).map(field);
  const pass = {
    formatVersion: 1, passTypeIdentifier: subject("0.9.2342.19200300.100.1.1", "pass type"), teamIdentifier: subject("2.5.4.11", "team"),
    serialNumber: id || card.hash, organizationName: "intro.", description: `${say.card}: ${card.name}`,
    ...(logo ? {} : { logoText: card.company || "intro." }),
    backgroundColor: css(bg), foregroundColor: css(ink), labelColor: css(label), suppressStripShine: true,
    barcodes: [{ format: "PKBarcodeFormatQR", message: card.url, messageEncoding: "iso-8859-1", altText: say.scan }],
    storeCard: { secondaryFields: some(["phone", "email"]), backFields: [{ key: "open", label: say.open, value: card.url }, ...some(["role", "company", "phone", "email", "website", "website2", "linkedin", "instagram"])] }
  };
  const files = { "pass.json": strToU8(JSON.stringify(pass)), "strip@3x.png": bytes(strip) };
  for (const n in ICONS) files[n] = bytes(ICONS[n]);
  if (logo) files["logo@3x.png"] = bytes(logo);
  const manifest = JSON.stringify(Object.fromEntries(Object.entries(files).map(([n, b]) => [n, sha1(b)])));
  files["manifest.json"] = strToU8(manifest);

  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifest, "utf8");
  p7.addCertificate(cert); p7.addCertificate(forge.pki.certificateFromPem(row.chain));
  p7.addSigner({
    key: forge.pki.privateKeyFromPem(row.private_key), certificate: cert, digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [{ type: forge.pki.oids.contentType, value: forge.pki.oids.data }, { type: forge.pki.oids.messageDigest }, { type: forge.pki.oids.signingTime, value: new Date() }]
  });
  p7.sign({ detached: true });
  files.signature = Uint8Array.from(forge.asn1.toDer(p7.toAsn1()).getBytes(), x => x.charCodeAt(0));
  return zipSync(files, { level: 0 });
}

/* ---------- Google ---------- */
function jwt(claims, pem) {
  const head = b64url('{"alg":"RS256","typ":"JWT"}') + "." + b64url(utf8(JSON.stringify(claims))), md = forge.md.sha256.create();
  md.update(head);
  return head + "." + b64url(forge.pki.privateKeyFromPem(pem).sign(md));
}
const both = (lang, value) => ({ defaultValue: { language: lang, value } });
export function googleObject(card, row, lang) {
  const say = SAY[lang], image = file => ({ sourceUri: { uri: SITE + "wallet/" + file } });
  return {
    id: `${row.issuer_id}.${card.hash}`, classId: `${row.issuer_id}.intro-card`, state: "ACTIVE",
    cardTitle: both(lang, card.company || "intro."), header: both(lang, card.name), ...(card.role ? { subheader: both(lang, card.role) } : {}),
    hexBackgroundColor: look(card).bg, logo: image("logo.png"), heroImage: image(card.theme + ".png"),
    barcode: { type: "QR_CODE", value: card.url, alternateText: say.scan },
    textModulesData: ["phone", "email"].filter(k => card[k]).map(k => ({ id: k, header: say[k], body: card[k] }))
  };
}
export async function googleLink(card, row, lang, fetcher) {
  const now = Math.floor(Date.now() / 1000), object = googleObject(card, row, lang), classes = [{ id: object.classId }];
  const link = payload => "https://pay.google.com/gp/v/save/" + jwt({ iss: row.account, aud: "google", typ: "savetowallet", iat: now, origins: [new URL(SITE).origin], payload }, row.private_key);
  const whole = link({ genericClasses: classes, genericObjects: [object] });
  if (whole.length <= 1800) return whole;
  // Google asks for links under 1800 characters. Longer cards are handed to Google first and the link carries only their id.
  const ask = async (url, body, headers) => {
    const res = await fetcher(url, { method: "POST", headers, body });
    if (!res.ok && res.status !== 409) throw Error(`Google answered ${res.status} at ${new URL(url).pathname}`);
    return res.json();
  };
  const TOKEN = "https://oauth2.googleapis.com/token";
  const assertion = jwt({ iss: row.account, scope: "https://www.googleapis.com/auth/wallet_object.issuer", aud: TOKEN, iat: now, exp: now + 600 }, row.private_key);
  const { access_token } = await ask(TOKEN, new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }));
  const api = "https://walletobjects.googleapis.com/walletobjects/v1/", headers = { authorization: "Bearer " + access_token, "content-type": "application/json" };
  await ask(api + "genericClass", JSON.stringify(classes[0]), headers); // 409: it is already there
  await ask(api + "genericObject", JSON.stringify(object), headers);
  return link({ genericObjects: [{ id: object.id, classId: object.classId }] });
}

// Builds dist/: one HTML file with its text, styles and script inside, plus the fonts.
// The text is written into the page here, so it shows even when a visitor's browser blocks the script.
import { readFileSync, mkdirSync, writeFileSync, cpSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const text = f => readFileSync(f, "utf8");
const FILES = ["vendor/qrcode.js", "js/i18n.js", "js/card.js", "js/render.js", "js/motion.js"];

const page = vm.createContext({ navigator: { language: "bg" }, TextEncoder, TextDecoder, URL, btoa, atob });
vm.runInContext(FILES.map(text).join("\n"), page);
const run = code => vm.runInContext(code, page);
const say = key => {
  const v = run(`t(${JSON.stringify(key)})`);
  if (typeof v !== "string") throw Error("No text for " + key);
  return v;
};
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

let html = text("index.html");
const fill = (what, re, fn) => {
  let n = 0;
  html = html.replace(re, (...m) => (n++, fn(...m)));
  if (!n) throw Error("Nothing to fill for " + what);
};
fill("data-t", /(<(\w+)\b[^>]*\bdata-t="(\w+)"[^>]*>)<\/\2>/g, (_, open, tag, key) => `${open}${esc(say(key))}</${tag}>`);
fill("data-h", /(<(\w+)\b[^>]*\bdata-h="(\w+)"[^>]*>)<\/\2>/g, (_, open, tag, key) => `${open}${say(key)}</${tag}>`);
fill("data-list", /(<([uo]l)\b[^>]*\bdata-list="(\w+)"[^>]*>)<\/\2>/g, (_, open, tag, key) => `${open}${run(`listHtml("${key}")`)}</${tag}>`);
fill("data-p", /\bdata-p="(\w+)"/g, (m, key) => `${m} placeholder="${esc(say(key))}"`);
fill("data-a", /\bdata-a="(\w+)"/g, (m, key) => `${m} aria-label="${esc(say(key))}"`);
fill("data-lang", /(<button\b[^>]*\bdata-lang>)<\/button>/g, (_, open) => `${open}EN</button>`);
fill("data-demo-qr", /(<span class="qr" data-demo-qr>)<\/span>/g, (_, open) => `${open}${run("qrSvg(vcard(sample()))")}</span>`);

const slots = {
  "hero-card": "heroHtml({ ...sample(), theme: 'orbit' })",
  "ph-face": "initials(sample().name)",
  "ph-name": "esc(sample().name)",
  "ph-role": "esc(sample().role)",
  "hero-swatches": "swatchesHtml('orbit')",
  "mo-steps": "motionSteps()",
  "mo-a": "motionYours({ ...sample(), theme: 'orbit' })",
  "mo-b": "motionTheirs({ ...sample(), theme: 'orbit' })",
  "n-old": "String(typedCount(sample()))",
  "cmp-paper": "paperHtml(sample())",
  "cmp-keys": "keysHtml(sample())",
  "cmp-card": "cardHtml({ ...sample(), theme: 'orbit' }, { qr: qrSvg(vcard(sample())) })",
  "cmp-sheet": "sheetHtml(sample())",
  "wall": "wallHtml(theme => ({ ...sample(), theme }))",
  "vs": "versusHtml()",
  "faq": "faqHtml()"
};
for (const id in slots) fill("#" + id, new RegExp(`(<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>)</\\2>`), (_, open, tag) => `${open}${run(slots[id])}</${tag}>`);

const css = ["css/style.css", "css/card.css", "css/motion.css"].map(text).join("\n").replaceAll("../fonts/", "./fonts/");
fill("styles", /(<link rel="stylesheet"[^>]*>\s*)+/, () => `<style>\n${css}</style>\n`);
fill("scripts", /(<script src="[^>]*><\/script>\s*)+/, () => "");
// One function scope for all files: nothing a browser extension defines can clash with our names.
const js = [...FILES, "js/wallet.js", "js/premium.js", "js/app.js"].map(text).join("\n");
if (/<\/script/i.test(js)) throw Error("A closing script tag inside the script");
fill("body", "</body>", () => `<script>(() => {\n${js}\n})();</script>\n</body>`);

if (js.includes('const SELLER = "";')) throw Error("SELLER in js/premium.js is empty: the terms must say who sells");

mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
cpSync("fonts", "dist/fonts", { recursive: true });
cpSync("wallet", "dist/wallet", { recursive: true });
cpSync("favicon.svg", "dist/favicon.svg");
console.log("dist/index.html", Math.round(html.length / 1024) + " KB");

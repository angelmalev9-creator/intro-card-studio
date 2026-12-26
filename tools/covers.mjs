// Draws blog/img/<article>.jpg, the picture that Facebook, Viber and Google show. Run by hand after adding an article or changing its title.
// Needs Playwright with Chromium, which the site itself does not use.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { readdirSync, mkdirSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const { chromium } = createRequire(import.meta.url)("playwright");
mkdirSync("blog/img", { recursive: true });
execFileSync("node", ["tools/build.mjs"], { env: { ...process.env, COVERS: "1" }, stdio: "inherit" });

const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
const only = process.argv.slice(2);
for (const slug of readdirSync("blog").filter(f => f.endsWith(".html")).map(f => f.slice(0, -5))) {
  if (only.length && !only.includes(slug)) continue;
  await page.goto(pathToFileURL(`dist/blog/${slug}/index.html`).href);
  await page.addStyleTag({ content: `
    body{overflow:hidden}.top,.skip,.prose,.try,.more-posts,footer,.crumb,.lead,.fine{display:none!important}
    .post-head{width:1200px;height:630px;padding:0 56px;grid-template-columns:600px 1fr;gap:36px}
    .blog h1{font-size:84px;line-height:.93}.post-head>div:first-child::after{content:"intro.";display:block;font:850 46px/1 var(--text);letter-spacing:-.06em;margin-top:34px}` });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `blog/img/${slug}.jpg`, type: "jpeg", quality: 86 });
}
await browser.close();

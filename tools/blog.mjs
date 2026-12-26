// Builds dist/blog/ from blog/*.html, and the sitemap. A file is a JSON head, a line with ---, and the article.
// The file name is the address, so a published article keeps its name.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";

export const SITE = "https://angelmalev9-creator.github.io/intro-card-studio/";
// IndexNow (Bing, Yandex and others, not Google) reads this file to see that the site is ours. It is public by design.
export const INDEXNOW_KEY = "7d0c5c1e4f7b4b0f9a35d2c86e1b7a94";

const text = f => readFileSync(f, "utf8");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const MONTHS = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];
// Keeps words such as "по-добро" on one line.
const heading = s => esc(s).replace(/[^\s:]+-[^\s:]+/g, "<span class=\"whole\">$&</span>");
const day = iso => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const json = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

function read(file) {
  const [head, body] = text("blog/" + file).split(/\n---\n/), slug = file.replace(/\.html$/, ""), a = { ...JSON.parse(head), slug, body };
  for (const k of ["title", "description", "lead", "short", "theme", "published", "updated", "related"]) if (!a[k]) throw Error(`${file}: no ${k}`);
  if (a.description.length > 160) throw Error(`${file}: the description is ${a.description.length} characters, Google cuts at about 160`);
  if (!existsSync(`blog/img/${slug}.jpg`) && !process.env.COVERS) throw Error(`${file}: no cover, run node tools/covers.mjs`);
  a.url = `${SITE}blog/${slug}/`;
  a.minutes = Math.max(1, Math.round(body.replace(/<[^>]+>/g, " ").split(/\s+/).length / 200));
  return a;
}

// run: evaluates code next to the site's own card functions.
export function buildBlog(run) {
  const articles = readdirSync("blog").filter(f => f.endsWith(".html")).map(read).sort((a, b) => b.published.localeCompare(a.published) || !!b.first - !!a.first || a.title.localeCompare(b.title, "bg"));
  const find = slug => articles.find(a => a.slug === slug) || (() => { throw Error("No article " + slug); })();
  const card = theme => run(`cardHtml({ ...sample(), theme: ${JSON.stringify(theme)} }, { qr: qrSvg(vcard(sample())) })`);
  // The same address the site makes, for the free design.
  const demo = "{ ...sample(), theme: 'minimal' }";
  const pieces = a => ({
    card: () => `<div class="in-card" aria-hidden="true">${card(a.theme)}</div>`,
    "card-free": () => `<div class="in-card" aria-hidden="true">${card("minimal")}</div>`,
    "qr-link": () => run(`qrSvg(${JSON.stringify(SITE)} + "#c=" + encodeCard(${demo}))`).replace('alt=""', 'alt="QR код, който отваря примерна визитка"'),
    "qr-contact": () => run("qrSvg(vcard(sample()))").replace('alt=""', 'alt="QR код, който съдържа примерен контакт"')
  });

  const css = ["css/style.css", "css/card.css", "css/blog.css"].map(text).join("\n");
  const version = createHash("sha256").update(css).digest("hex").slice(0, 8);

  const page = ({ up, url, title, description, theme, image, type, data, main }) => `<!doctype html>
<html lang="bg" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="max-image-preview:large">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="intro.">
<meta property="og:locale" content="bg_BG">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${up}fonts/sofia-sans-extra-condensed-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}blog/blog.css?v=${version}">
${data.map(json).join("\n")}
</head>
<body class="blog">
<a class="skip" href="#main">Към съдържанието</a>
<header class="top">
  <a class="logo" href="${up}" aria-label="intro.">intro<i></i></a>
  <nav><a href="${up}#how">Как работи</a><a href="${up}#styles">Дизайни</a><a href="${up}#price">Цена</a><a href="${up}blog/">Блог</a></nav>
  <a class="btn dark" href="${up}">Направи визитка</a>
</header>
<main id="main">
${main}
</main>
<footer><a class="logo" href="${up}" aria-label="intro.">intro<i></i></a><span>Направено за хората, които се запознават.</span><a class="link" href="${up}blog/">Всички статии</a><a class="link" href="${up}">Начало</a></footer>
</body>
</html>
`;
  const tile = (a, up, h) => `<a class="post" href="${up}blog/${a.slug}/"><span class="post-pic g-${a.theme}" aria-hidden="true">${card(a.theme)}</span><div><${h}>${heading(a.title)}</${h}><p>${esc(a.short)}</p></div></a>`;
  const publisher = { "@type": "Organization", name: "intro.", url: SITE, logo: SITE + "wallet/logo.png" };
  const crumbs = list => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
  const write = (dir, html) => { mkdirSync("dist/" + dir, { recursive: true }); writeFileSync(`dist/${dir}/index.html`, html); };

  for (const a of articles) {
    const make = pieces(a), image = `${SITE}blog/img/${a.slug}.jpg`;
    const body = a.body.replace(/\{\{([\w-]+)\}\}/g, (_, k) => { if (!make[k]) throw Error(`${a.slug}: no piece ${k}`); return make[k](); }).trim();
    for (const [, slug] of body.matchAll(/href="\.\.\/([\w-]+)\/"/g)) find(slug);
    write("blog/" + a.slug, page({
      up: "../../", url: a.url, title: a.title, description: a.description, theme: a.theme, image, type: "article",
      data: [{ "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.description, image, datePublished: a.published, dateModified: a.updated, inLanguage: "bg", mainEntityOfPage: a.url, author: { "@type": "Organization", name: "intro.", url: SITE }, publisher },
        crumbs([["intro.", SITE], ["Блог", SITE + "blog/"], [a.title, a.url]])],
      main: `<article>
<header class="post-head">
  <div><p class="crumb"><a href="../">Блог</a></p><h1>${heading(a.title)}</h1><p class="lead">${esc(a.lead)}</p><p class="fine"><time datetime="${a.updated}">${a.updated === a.published ? "" : "Обновена на "}${day(a.updated)}</time>, ${a.minutes} мин. четене</p></div>
  <div class="post-card" aria-hidden="true">${card(a.theme)}</div>
</header>
<div class="prose">
${body}
</div>
</article>
<aside class="try"><h2>Направи своята визитка</h2><p>Пишеш името си и я виждаш веднага. Без приложение и без регистрация, основната версия е €0.</p><a class="btn dark big" href="../../">Започни безплатно</a></aside>
<section class="more-posts"><h2>Прочети още</h2><div class="posts">${a.related.map(s => tile(find(s), "../../", "h3")).join("")}</div></section>`
    }));
  }

  const about = "Как да направиш дигитална визитка, да споделиш контакта си с QR код и да избереш между хартия, NFC и телефон. Кратки статии с примери и цени.";
  write("blog", page({
    up: "../", url: SITE + "blog/", title: "Блог за визитки, QR кодове и контакти | intro.", description: about, theme: "orbit", image: `${SITE}blog/img/${articles[0].slug}.jpg`, type: "website",
    data: [{ "@context": "https://schema.org", "@type": "Blog", name: "Блогът на intro.", description: about, url: SITE + "blog/", inLanguage: "bg", publisher }, crumbs([["intro.", SITE], ["Блог", SITE + "blog/"]])],
    main: `<header class="post-head all"><div><h1>Как да те запомнят</h1><p class="lead">Кратки статии за визитки, QR кодове и споделяне на контакти. С примери, цени и стъпки, които можеш да пробваш веднага.</p></div></header>
<section class="more-posts"><div class="posts every">${articles.map(a => tile(a, "../", "h2")).join("")}</div></section>`
  }));

  writeFileSync("dist/blog/blog.css", css);
  cpSync("blog/img", "dist/blog/img", { recursive: true });
  writeFileSync(`dist/${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
  // The home page has no lastmod: Google ignores the date once it finds dates that are not true.
  const newest = articles.map(a => a.updated).sort().pop();
  const rows = [[SITE], [SITE + "blog/", newest], ...articles.map(a => [a.url, a.updated])];
  writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map(([loc, mod]) => `<url><loc>${loc}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
  console.log("dist/blog", articles.length + " articles");
}

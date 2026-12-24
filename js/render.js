// Page fragments as plain strings. The build writes them into the HTML, the page repaints them on change.
"use strict";
const sample = () => ({ ...EMPTY, name: t("ph").name, role: t("ph").role, company: t("ph").company, phone: t("ph").phone, email: t("ph").email, website: t("ph").website });

// Fewer details in this code keep it coarse enough to scan straight off a screen.
const heroHtml = c => cardHtml(c, { qr: qrSvg(vcard({ ...EMPTY, name: c.name, phone: c.phone, email: c.email })) });
const HERO = ["orbit", "aurum", "neon", "cosmos", "flora", "prisma", "minimal"];
const swatchesHtml = on => (HERO.includes(on) ? HERO : [on, ...HERO]).map(th => `<button type="button" class="sw-${th}" data-theme="${th}" aria-pressed="${th === on}"><i></i>${THEME_NAMES[th]}</button>`).join("") + `<a href="#styles">${t("allStyles")}</a>`;
const wallHtml = cardFor => [["moving", ANIMATED], ["still", STILL]].map(([kind, list]) => `<div class="wall-head"><h3>${t(kind)}</h3><p>${t(kind + "Say")}</p></div><div class="wall-row">${list.map(th => tileHtml(th, cardFor)).join("")}</div>`).join("");
const tileHtml = (th, cardFor) => `<button type="button" class="tile g-${th}" data-pick="${th}">${cardHtml(cardFor(th), { tag: "span" })}<span class="tile-name"><b>${THEME_NAMES[th]}</b><span>${t("styleSay")[th]}</span></span><span class="tile-go">${t("useStyle")}</span></button>`;

// The comparison counts the characters of a real contact: the visitor's own as soon as there is a name.
const cmpCard = c => c.name.trim() ? { ...c, phone: c.phone || sample().phone, email: c.email || t("anyEmail") } : { ...sample(), theme: c.theme };
const typed = c => [[t("fName"), c.name.trim()], [t("fPhone"), c.phone.replace(/\s/g, "")], [t("fEmail"), c.email.trim()]];
const typedCount = c => typed(c).reduce((n, [, v]) => n + [...v].length, 0);
const keysHtml = c => { let i = 0; return typed(c).map(([label, v]) => `<span>${label}</span><p>${[...v].map(x => `<kbd style="--i:${i++}">${x === " " ? "&nbsp;" : esc(x)}</kbd>`).join("")}</p>`).join(""); };
const paperHtml = c => `<b>${esc(c.name)}</b><span>${esc(c.role)}</span><span>${esc(c.phone)}</span><span>${esc(c.email)}</span>`;
const sheetHtml = c => `<span class="ph-face">${esc(initials(c.name))}</span><div><b>${esc(c.name)}</b><small>${esc(c.phone)}</small></div><em>${t("saveContact")}</em>`;

const versusHtml = () => `<div role="row" class="vs-top"><span role="columnheader"></span><b role="columnheader">${t("vsOld")}</b><b role="columnheader">${t("vsNew")}</b></div>` +
  t("vs").map(([when, old, now]) => `<div role="row"><h3 role="rowheader">${when}</h3><p role="cell" class="was"><b>${t("vsOld")}</b>${old}</p><p role="cell" class="now"><b>${t("vsNew")}</b>${now}</p></div>`).join("");
const faqHtml = () => t("faq").map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("");
const listHtml = k => t(k).map(x => `<li>${esc(x)}</li>`).join("");

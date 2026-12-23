// Page fragments as plain strings. The build writes them into the HTML, the page repaints them on change.
"use strict";
const sample = () => ({ ...EMPTY, name: t("ph").name, role: t("ph").role, company: t("ph").company, phone: t("ph").phone, email: t("ph").email, website: t("ph").website });
const RACE = () => ({ ...EMPTY, name: t("pName"), role: t("pRole"), phone: "0888 555 014", email: "k.petrov@example.com" });

// Fewer details in this code keep it coarse enough to scan straight off a screen.
const heroHtml = c => cardHtml(c, { qr: qrSvg(vcard({ ...EMPTY, name: c.name, phone: c.phone, email: c.email })) });
const swatchesHtml = on => THEMES.map(th => `<button type="button" class="sw-${th}" data-theme="${th}" aria-pressed="${th === on}"><i></i>${THEME_NAMES[th]}</button>`).join("");
const wallHtml = cardFor => THEMES.map(th => `<button type="button" class="tile g-${th}" data-pick="${th}">${cardHtml(cardFor(th), { tag: "span" })}<span class="tile-name"><b>${THEME_NAMES[th]}</b><span>${t("styleSay")[th]}</span></span><span class="tile-go">${t("useStyle")}</span></button>`).join("");
const raceHtml = () => cardHtml({ ...EMPTY, name: t("pName"), role: t("pRole"), theme: "blue" }, { qr: qrSvg(vcard(RACE())) });
const versusHtml = () => `<div role="row" class="vs-top"><span role="columnheader"></span><b role="columnheader">${t("oldWay")}</b><b role="columnheader">${t("newWay")}</b></div>` +
  t("vs").map(([when, old, now]) => `<div role="row"><h3 role="rowheader">${when}</h3><p role="cell" class="was" data-l="${t("oldWay")}"><span>${old}</span></p><p role="cell" class="now" data-l="${t("newWay")}">${now}</p></div>`).join("");
const faqHtml = () => t("faq").map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("");
const listHtml = k => t(k).map(x => `<li>${esc(x)}</li>`).join("");

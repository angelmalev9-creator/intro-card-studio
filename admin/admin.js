"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const NAMES = { orbit: "Terra", night: "Obsidian", blue: "Cobalt", paper: "Maison", mint: "Grove", minimal: "Essential" };
const ZONE = "Europe/Sofia", DAYS = 30;
const dayKey = d => d.toLocaleDateString("sv-SE", { timeZone: ZONE });
const money = (cents, currency) => new Intl.NumberFormat("bg-BG", { style: "currency", currency }).format(cents / 100);
const when = s => new Date(s * 1000).toLocaleString("bg-BG", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const sum = list => list.reduce((n, c) => n + c.n, 0);
let data = null, show = "buyers", who = "all";

function paintTiles() {
  const totals = {};
  for (const b of data.buyers) if (b.amount) totals[b.currency] = (totals[b.currency] || 0) + b.amount;
  const gifts = data.buyers.filter(b => !b.amount).length, paid = data.buyers.length - gifts, cards = sum(data.cards);
  const tile = (label, value, note) => `<div><dl><dt>${label}</dt><dd>${value}</dd></dl><small>${note}</small></div>`;
  $("#tiles").innerHTML = tile("Направени визитки", data.cards.length ? cards : "–", data.cards.length ? `${data.contacts.length} души са оставили данните си` : "още няма преброени") +
    tile("Купили Premium", paid, gifts ? `и още ${gifts} с код за €0` : "платени поръчки") +
    tile("Платено", Object.entries(totals).map(([c, n]) => esc(money(n, c))).join("<br>") || "€0", "преди таксите и върнатите пари") +
    tile("Отворили плащането", data.opened, "броят се и отказалите се");
}
function perDay() {
  const count = {};
  if (show === "buyers") for (const b of data.buyers) { const k = dayKey(new Date(b.at * 1000)); count[k] = (count[k] || 0) + 1; }
  else for (const c of data.cards) count[c.day] = (count[c.day] || 0) + c.n;
  const noon = new Date(dayKey(new Date()) + "T12:00:00Z");
  return Array.from({ length: DAYS }, (_, i) => { const d = new Date(noon - (DAYS - 1 - i) * 864e5), k = d.toISOString().slice(0, 10); return { n: count[k] || 0, label: d.toLocaleDateString("bg-BG", { timeZone: "UTC", day: "numeric", month: "short" }) }; });
}
function paintChart() {
  $$("[data-show]").forEach(b => b.setAttribute("aria-pressed", b.dataset.show === show));
  const days = perDay(), most = Math.max(...days.map(d => d.n)), box = $("#chart");
  if (!most) { box.innerHTML = `<p class="none">${show === "buyers" ? "Няма покупки през последните 30 дни." : "Няма преброени визитки през последните 30 дни."}</p>`; return; }
  const unit = 10 ** Math.floor(Math.log10(most)), step = Math.max(1, [.5, 1, 2, 5].map(k => k * unit).find(s => most / s <= 4) || unit * 5), top = Math.ceil(most / step) * step;
  const W = Math.max(300, box.clientWidth), H = 220, left = 12 + String(top).length * 8, floor = H - 26, slot = (W - left) / DAYS, wide = Math.min(24, slot - 2), every = W < 560 ? 7 : 4;
  const y = v => floor - v / top * (floor - 12);
  let out = "";
  for (let v = 0; v <= top; v += step) out += `<line class="grid" x1="${left}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  days.forEach((d, i) => {
    const x = left + i * slot + (slot - wide) / 2, r = Math.min(4, wide / 2, floor - y(d.n)), say = `${d.label}: ${d.n}`;
    out += `<rect class="hit" tabindex="0" role="img" aria-label="${say}" data-tip="${say}" x="${left + i * slot}" y="0" width="${slot}" height="${floor}"/>`;
    if (d.n) out += `<path class="bar" pointer-events="none" d="M${x} ${floor}V${y(d.n) + r}q0-${r} ${r}-${r}h${wide - 2 * r}q${r} 0 ${r} ${r}V${floor}z"/>`;
    if ((DAYS - 1 - i) % every === 0) out += `<text x="${Math.min(W - 18, x + wide / 2)}" y="${H - 6}" text-anchor="middle">${d.label}</text>`;
  });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${out}</svg>`;
}
function paintDesigns() {
  const count = {};
  for (const c of data.cards) count[c.design] = (count[c.design] || 0) + c.n;
  const list = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 12), most = list[0]?.[1];
  $("#designs-panel").hidden = !list.length;
  const W = Math.max(120, $("#designs").clientWidth - 122);
  $("#designs").innerHTML = list.map(([k, n]) => { const w = Math.max(4, n / most * (W - 60)); return `<div><span>${esc(NAMES[k] || k)}</span><svg viewBox="0 0 ${W} 20"><path class="bar" d="M0 1h${w - 4}q4 0 4 4v10q0 4-4 4h-${w - 4}z"/><text x="${w + 8}" y="15">${n}</text></svg></div>`; }).join("");
}
// One row per person: a card and a purchase with the same email belong together.
function people() {
  const list = data.contacts.map(c => ({ name: c.name, email: c.email, phone: c.phone, design: c.design, paid: c.paid, at: Date.parse(c.agreed_at) / 1000, id: c.id, orders: [] })), byEmail = new Map();
  for (const p of list) if (p.email && !byEmail.has(p.email.toLowerCase())) byEmail.set(p.email.toLowerCase(), p);
  for (const b of data.buyers) {
    const key = b.email.toLowerCase();
    let p = byEmail.get(key);
    if (!p) { list.push(p = { name: b.name, email: b.email, phone: "", design: "", at: b.at, orders: [] }); if (key) byEmail.set(key, p); }
    p.orders.push(b); p.at = Math.max(p.at, b.at);
  }
  return list.sort((a, b) => b.at - a.at);
}
const paidText = p => { const all = {}; for (const o of p.orders) all[o.currency] = (all[o.currency] || 0) + o.amount; return Object.entries(all).map(([c, n]) => money(n, c)).join(" + "); };
function found() {
  const q = $("#find").value.trim().toLowerCase(), digits = q.replace(/[^\d]/g, "");
  return people().filter(p => (who === "all" || (who === "paid") === !!(p.orders.length || p.paid)) && (!q || (p.name + " " + p.email).toLowerCase().includes(q) || (digits.length > 2 && p.phone.replace(/\D/g, "").includes(digits))));
}
const stripeLink = o => /^pi_\w+$/.test(o.payment) ? `<a href="https://dashboard.stripe.com/acct_1UihatCbs3Hxyb6H/payments/${o.payment}" target="_blank" rel="noopener noreferrer">Виж в Stripe</a>` : "";
function paintUsers() {
  const list = found(), any = data.buyers.length + data.contacts.length;
  $$("[data-who]").forEach(b => b.setAttribute("aria-pressed", b.dataset.who === who));
  $("#csv").disabled = !list.length;
  $("#users").innerHTML = !list.length ? `<p class="none">${any ? "Няма такъв потребител." : "Още няма потребители. Тук ще се появи всеки, който си направи визитка и се съгласи да го пазим, и всеки, който купи Premium."}</p>` :
    `<table><thead><tr><th>Потребител</th><th>Телефон</th><th>Дизайн</th><th>Дата</th><th>Premium</th><th></th></tr></thead><tbody>${list.map(p => `<tr><td class="who"><b>${esc(p.name || "Без име")}</b>${p.email ? `<a href="mailto:${esc(encodeURIComponent(p.email).replace("%40", "@"))}">${esc(p.email)}</a>` : ""}</td><td data-l="Телефон">${p.phone ? `<a href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}">${esc(p.phone)}</a>` : "–"}</td><td data-l="Дизайн">${esc(NAMES[p.design] || p.design || "–")}</td><td data-l="Дата">${when(p.at)}</td><td data-l="Premium">${p.orders.length ? esc(paidText(p)) + " " + p.orders.map(stripeLink).join(" ") : p.paid ? "Да, с друг имейл" : "–"}</td><td class="end">${p.id ? `<button type="button" class="drop" data-drop="${esc(p.id)}">Изтрий</button>` : ""}</td></tr>`).join("")}</tbody></table>`;
}
// The first press asks, the second one deletes.
async function drop(b) {
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Сигурно ли е?"; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.sure; b.textContent = "Изтрий"; } }, 4000); return; }
  b.disabled = true;
  let ok = false;
  try { ok = (await (await fetch("./api/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ forget: b.dataset.drop }) })).json()).ok; } catch {}
  if (ok) { data.contacts = data.contacts.filter(c => c.id !== b.dataset.drop); paint(); }
  else { b.disabled = false; $("#say").textContent = "Не успях да го изтрия. Опитай пак."; $("#say").hidden = false; }
}
function paint() { paintTiles(); paintChart(); paintDesigns(); paintUsers(); }

const LOCKED = "intro-admin-angel-malevs-projects.vercel.app"; // the address that asks for a Vercel sign-in
const WHY = { open: "Таблото не е заключено, затова не показва данни. Във Vercel отвори проекта intro-admin, Settings, Deployment Protection, и включи Vercel Authentication.", refused: "Сървърът не позна таблото и не даде данните.", "no key": "Липсва ключът от Stripe в Supabase (STRIPE_READ_KEY)." };
async function load() {
  $("#reload").disabled = true; $("#when").textContent = "Зареждам…";
  let why = "";
  try {
    const res = await fetch("./api/users", { cache: "no-store" });
    if (!/json/.test(res.headers.get("content-type"))) why = "Входът ти изтече. Презареди страницата.";
    else { const got = await res.json(); if (got.why === "open" && location.hostname !== LOCKED) return location.replace("https://" + LOCKED); if (got.ok) data = got; else why = WHY[got.why] || "Stripe или Supabase не отговори. Опитай пак след малко."; }
  } catch { why = "Няма връзка или входът ти изтече. Презареди страницата."; }
  if (!why && data.more) why = "Поръчките са много и тук са само най-новите 3000.";
  $("#say").textContent = why; $("#say").hidden = !why;
  $("#when").textContent = data && !(why && !data.more) ? "Обновено в " + new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" }) : "";
  $("#reload").disabled = false;
  if (data) paint();
}
// A leading = + - @ would run as a formula in Excel, so such text gets an apostrophe.
const cell = v => `"${String(v ?? "").replace(/^(?!\+[\d ()]+$)[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
$("#csv").addEventListener("click", () => {
  const lines = [["Име", "Имейл", "Телефон", "Дизайн", "Дата", "Premium"], ...found().map(p => [p.name, p.email, p.phone, NAMES[p.design] || p.design, when(p.at), p.orders.length ? paidText(p) : p.paid ? "да, с друг имейл" : "не"])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map(l => l.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = "intro-potrebiteli.csv"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
$("#find").addEventListener("input", () => data && paintUsers());
$("#reload").addEventListener("click", load);
document.addEventListener("click", e => { const b = e.target.closest("[data-show]"); if (b && data) { show = b.dataset.show; paintChart(); } const w = e.target.closest("[data-who]"); if (w && data) { who = w.dataset.who; paintUsers(); } const d = e.target.closest("[data-drop]"); if (d) drop(d); });
const tip = e => { const el = e.target.closest?.("[data-tip]"), t = $("#tip"); t.hidden = !el; if (!el) return; const r = el.getBoundingClientRect(); t.textContent = el.dataset.tip; t.style.left = Math.min(innerWidth - 60, Math.max(60, r.left + r.width / 2)) + "px"; t.style.top = Math.max(50, r.top + 20) + "px"; };
for (const type of ["pointerover", "focusin"]) document.addEventListener(type, tip);
let wait; addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (data) { paintChart(); paintDesigns(); } }, 150); });
$("#csv").disabled = true;
load();

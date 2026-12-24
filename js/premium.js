// Premium: a one-time purchase on Stripe. While SHOP is empty nothing is sold and everything stays open.
"use strict";
// buy: the Stripe payment link. check: the function that confirms a purchase.
const SHOP = { buy: "https://buy.stripe.com/6oU3cubwTac7clTdMK2Ry00", check: "https://oubnkwtknojtuxupifes.supabase.co/functions/v1/premium" };
// Who sells, as it must stand in the terms: name, company number, address, email. The build stops while it is empty.
const SELLER = "";

let paidId = "";
try { paidId = localStorage.getItem("intro-premium") || ""; } catch {}
const hasPremium = () => !SHOP.buy || !!paidId;
const isPremium = c => c.theme !== "minimal" || !!c.logo || !c.brand;
const plain = c => ({ ...c, theme: "minimal", accent: "", logo: "", brand: true });

// ok, none, many, off or error.
async function confirmPurchase(what) {
  try {
    const res = await fetch(SHOP.check, { method: "POST", body: new URLSearchParams(what) }), out = await res.json();
    if (!out.ok) return out.why || "error";
    paidId = out.session;
    try { localStorage.setItem("intro-premium", paidId); } catch {}
    return "ok";
  } catch { return "error"; }
}
const termsHtml = () => [`${t("seller")} ${SELLER}`, ...t("termsText")].map(x => `<p>${esc(x)}</p>`).join("");
// The law wants the buyer to have the contract and their consent in a form they can keep.
const proofText = () => "\ufeff" + [t("proofTitle"), `${t("proofNo")} ${paidId}`, `${t("seller")} ${SELLER}`, ...t("termsText"), t("proofConsent")].join("\r\n\r\n");
const offerHtml = () => `<h2 id="ed-title" tabindex="-1">${t("ofTitle")}</h2><p class="sub">${t("ofLead")}</p>
<p class="sum">€9.99 <small>${t("once")}</small></p><ul class="of-list">${listHtml("proList")}</ul>
<button type="button" class="btn dark big wide" id="of-buy">${t("ofBuy")}</button><p class="fine">${t("ofFine")} <button type="button" class="link" data-terms>${t("terms")}</button></p>
<button type="button" class="btn line wide" id="of-free">${t("ofFree")}</button>
<details class="more"><summary>${t("ofHave")}</summary><form id="of-restore" class="restore"><label class="f"><span>${t("ofEmail")}</span><input type="email" name="email" required autocomplete="email"></label><button class="btn line">${t("ofRestore")}</button></form><p class="fine" id="of-say" role="status"></p></details>
<div class="share-end"><button type="button" class="link" id="back">${t("back")}</button></div>`;

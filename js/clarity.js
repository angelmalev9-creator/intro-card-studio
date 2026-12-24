// Microsoft Clarity: recordings and heatmaps of the landing page and the editor, only after the visitor agrees.
// Clarity hides what is typed. Places that repeat a visitor's details carry data-clarity-mask, which hides text and pictures there.
"use strict";
const CLARITY = "zy5efo3b2r";
let agreed = "";
try { agreed = localStorage.getItem("intro-clarity") || ""; } catch {}

// A shared card holds someone's contact in its address, and the way back from Stripe holds the purchase: never load there.
const privatePage = () => /^#(c|card)=/.test(location.hash) || new URLSearchParams(location.search).has("paid");
function startClarity() {
  if (agreed !== "yes" || window.clarity || privatePage()) return;
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", CLARITY);
  window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
}
function paintClarity() {
  const bar = document.querySelector("#ask"), open = !agreed && !privatePage();
  bar.hidden = !open;
  document.querySelector("#clarity-on").checked = agreed === "yes";
}
function answerClarity(yes) {
  agreed = yes ? "yes" : "no";
  try { localStorage.setItem("intro-clarity", agreed); } catch {}
  paintClarity();
  if (yes) return startClarity();
  if (!window.clarity) return;
  // Clears the cookies of Clarity. The reload then leaves the page without its script.
  window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  location.reload();
}

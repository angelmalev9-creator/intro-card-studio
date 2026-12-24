// "How it works": two phones play the hand-over step by step.
// The section carries the classes s0..sN for every step reached, so CSS alone decides what is on screen.
"use strict";
const MOTION_MS = [2700, 3700, 3000, 2500, 3600];

// Your phone: lock screen, wallet, pass.
const motionYours = c => `<i class="mo-key"></i><span class="mo-twice">${t("twice")}</span><div class="mo-glass">
<div class="mo-lock"><time>9:41</time></div>
<div class="mo-wallet"><b>Wallet</b><span class="mo-other bank">${t("bankCard")}</span><span class="mo-other club">${t("clubCard")}</span><div class="mo-mine">${cardHtml(c)}</div><i class="mo-tap"></i></div>
<div class="mo-pass"><b>intro.</b><strong style="--fs:${nameSize(nameLines(c.name), 21, 80, .43)}cqw">${nameLines(c.name).map(esc).join("<br>")}</strong><span>${esc(c.role)}</span><div class="mo-qr">${qrSvg(vcard({ ...EMPTY, name: c.name, phone: c.phone }))}</div></div>
<i class="mo-island"></i></div>`;

// Their phone: camera, your card in the browser, saved contact.
const motionTheirs = c => `<div class="mo-glass">
<div class="mo-camera"><div class="mo-aim"><div class="mo-qr">${qrSvg(vcard({ ...EMPTY, name: c.name, phone: c.phone }))}</div><i></i><i></i><i></i><i></i></div><span class="mo-found">intro. ${esc(c.name)}</span></div>
<div class="mo-page">${cardHtml(c)}<strong style="--fs:${nameSize(nameLines(c.name), 17, 84, .43)}cqw">${esc(c.name)}</strong><span>${esc(c.role)}</span><em>${t("saveContact")}<i class="mo-tap"></i></em><p>${t("call")}</p><p>${t("mail")}</p></div>
<div class="mo-saved"><i></i><b>${esc(c.name)}</b><span>${t("inContacts")}</span></div>
<i class="mo-island"></i></div>`;

const motionSteps = () => t("moSteps").map(([text, soon], i) => `<li><button type="button" data-step="${i}"><span>${text}</span>${soon ? `<small>${t("soon")}</small>` : ""}<i></i></button></li>`).join("");

function startMotion(root, calm) {
  const last = MOTION_MS.length - 1, toggle = root.querySelector("#mo-toggle");
  let step = last, playing = !calm, seen = false, timer;
  const show = n => {
    step = n;
    for (let i = 0; i <= last; i++) root.classList.toggle("s" + i, i <= n);
    root.querySelectorAll("[data-step]").forEach(b => +b.dataset.step === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
    root.style.setProperty("--ms", MOTION_MS[n] + "ms");
  };
  const run = () => {
    clearTimeout(timer);
    const on = playing && seen && !document.hidden;
    root.classList.toggle("playing", on);
    if (on) timer = setTimeout(() => { show((step + 1) % (last + 1)); run(); }, MOTION_MS[step]);
  };
  const label = () => { toggle.setAttribute("aria-label", t(playing ? "pause" : "play")); toggle.classList.toggle("paused", !playing); };
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-step]");
    if (b) { show(+b.dataset.step); run(); }
    if (e.target.closest("#mo-toggle")) { playing = !playing; label(); run(); }
  });
  new IntersectionObserver(([x]) => {
    const first = x.isIntersecting && !seen && playing && step === last;
    seen = x.isIntersecting;
    if (first) show(0);
    run();
  }, { threshold: .35 }).observe(root.querySelector(".mo-stage"));
  document.addEventListener("visibilitychange", run);
  show(calm ? 2 : last); label();
  return () => { show(step); label(); };
}

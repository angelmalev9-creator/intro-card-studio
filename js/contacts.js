// What the site sends to our server: one count per finished card, and the contact of a person who ticks the box in the editor.
"use strict";
const CARDS = "https://oubnkwtknojtuxupifes.supabase.co/functions/v1/cards";
const tell = async what => { try { return (await fetch(CARDS, { method: "POST", body: new URLSearchParams(what), keepalive: true })).ok; } catch { return false; } };
const note = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} };
const noted = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const looks = c => ({ design: c.theme, lang, paid: hasPremium() && isPremium(c) ? "1" : "0" });

// Once per browser, without a name or an id.
async function countCard(c) { if (!noted("intro-counted") && await tell({ do: "count", ...looks(c) })) note("intro-counted", "1"); }

// The id exists only while the box is ticked. It is random and lets this browser delete the contact later.
let keepId = noted("intro-keep");
function newKeepId() { keepId = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join(""); note("intro-keep", keepId); }
const keepContact = c => keepId && tell({ do: "save", agreed: "1", id: keepId, name: c.name, email: c.email, phone: c.phone, ...looks(c) });
async function dropContact() {
  if (!keepId) return;
  const id = keepId; keepId = ""; note("intro-keep", "");
  if (await tell({ do: "forget", id })) return;
  keepId = id; note("intro-keep", id);
  const box = document.querySelector("#keep"); if (box) box.checked = true;
  toast(t("errKeep"));
}

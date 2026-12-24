// Three things the site can ask for. count: one more finished card, without any details.
// save: keep the contact of a person who ticked the consent box. forget: delete it, the moment they untick it.
const SITE = "https://angelmalev9-creator.github.io";
const LIMITS = { name: 65, email: 90, phone: 35 };

export async function handle(req, run) {
  const answer = status => new Response(null, { status, headers: { "access-control-allow-origin": SITE, "cache-control": "no-store" } });
  if (req.method !== "POST" || req.headers.get("origin") !== SITE) return answer(403);
  try {
    const form = new URLSearchParams((await req.text()).slice(0, 4000)), v = k => (form.get(k) || "").trim();
    const card = { card_design: v("design"), card_lang: v("lang"), card_paid: v("paid") === "1" };
    const looks = /^[a-z]{2,20}$/.test(card.card_design) && /^(bg|en)$/.test(card.card_lang), known = /^[0-9a-f]{32}$/.test(v("id"));
    if (v("do") === "count" && looks) await run("count_card", card);
    else if (v("do") === "save" && looks && known && v("agreed") === "1" && v("name"))
      await run("save_contact", { contact_id: v("id"), ...card, ...Object.fromEntries(Object.entries(LIMITS).map(([k, n]) => ["contact_" + k, v(k).slice(0, n)])) });
    else if (v("do") === "forget" && known) await run("forget_contact", { contact_id: v("id") });
    else return answer(400);
    return answer(204);
  } catch (e) { console.error("cards", e?.code || e?.name); return answer(500); }
}

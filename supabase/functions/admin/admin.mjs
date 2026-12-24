// Data for the owner's dashboard: buyers straight from Stripe, plus the people who agreed to be kept and our own counters.
const API = "https://api.stripe.com/v1/checkout/sessions";
const PAGES = 30;

export async function purchases(shop, fetcher) {
  const all = [];
  let after = "", more = true;
  for (let page = 0; more && page < PAGES; page++) {
    const query = new URLSearchParams({ payment_link: shop.link, limit: "100", ...(after && { starting_after: after }) });
    const res = await fetcher(API + "?" + query, { headers: { authorization: "Bearer " + shop.key } });
    if (!res.ok) throw Error("Stripe answered " + res.status);
    const list = await res.json();
    all.push(...list.data);
    more = list.has_more && list.data.length > 0;
    after = list.data.at(-1)?.id;
  }
  return { all, more };
}

export async function report(shop, fetcher) {
  const [{ all, more }, cards, contacts] = await Promise.all([purchases(shop, fetcher), shop.cards(), shop.contacts()]);
  const paid = all.filter(s => s.status === "complete" && ["paid", "no_payment_required"].includes(s.payment_status));
  return {
    buyers: paid.map(s => ({
      name: s.customer_details?.name || "", email: s.customer_details?.email || "",
      at: s.created, amount: s.amount_total, currency: s.currency, payment: s.payment_intent || ""
    })),
    opened: all.length, more, cards, contacts
  };
}

export async function handle(req, shop, fetcher = fetch) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  try { await shop.verify((req.headers.get("authorization") || "").replace(/^Bearer /, "")); }
  catch (e) { console.log("admin: refused,", e?.code || e?.name); return json({ ok: false, why: "refused" }, 401); }
  if (req.method === "POST") {
    const id = new URLSearchParams((await req.text()).slice(0, 200)).get("forget") || "";
    if (!/^[0-9a-f]{32}$/.test(id)) return json({ ok: false, why: "error" }, 400);
    try { await shop.forget(id); return json({ ok: true }); }
    catch (e) { console.error("admin forget", e?.code || e?.name); return json({ ok: false, why: "error" }, 502); }
  }
  if (!shop.key) return json({ ok: false, why: "no key" }, 503);
  try { return json({ ok: true, ...await report(shop, fetcher) }); }
  catch (e) { console.error("admin", e?.name, e?.message); return json({ ok: false, why: "error" }, 502); }
}

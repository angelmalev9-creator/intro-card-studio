// Premium purchases. Stripe keeps the record of who paid, we only count how many devices a purchase has unlocked.
const API = "https://api.stripe.com/v1/checkout/sessions";
const DEVICES = 50;

// Takes the id that Stripe adds to the return address, or the email used at checkout. Gives the id of a paid purchase, or null.
export async function findPurchase({ session, email }, shop, fetcher) {
  const ask = async path => {
    const res = await fetcher(API + path, { headers: { authorization: "Bearer " + shop.key } });
    if (res.status === 404) return null;
    if (!res.ok) throw Error("Stripe answered " + res.status);
    return res.json();
  };
  // A full discount code leaves nothing to pay, and that is a purchase too.
  const paid = s => s && s.payment_link === shop.link && s.status === "complete" && ["paid", "no_payment_required"].includes(s.payment_status);
  if (/^cs_(live|test)_\w{10,200}$/.test(session)) {
    const s = await ask("/" + session);
    if (paid(s)) return s.id;
    console.log("premium: session", s ? "is known, " + s.status + ", " + s.payment_status : "is unknown to this " + (shop.key.includes("_live_") ? "live" : "test") + " key");
    return null;
  }
  if (/^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/.test(email)) {
    const list = await ask("?" + new URLSearchParams({ "customer_details[email]": email, limit: "20" }));
    return list?.data.find(paid)?.id || null;
  }
  return null;
}

export async function unlock(form, shop, fetcher) {
  if (!shop?.key || !shop.link) return [{ ok: false, why: "off" }, 503];
  const id = await findPurchase(form, shop, fetcher);
  if (!id) return [{ ok: false, why: "none" }, 200];
  return await shop.count(id) > DEVICES ? [{ ok: false, why: "many" }, 200] : [{ ok: true, session: id }, 200];
}

const SITE = "https://angelmalev9-creator.github.io";
export async function handle(req, shop, fetcher = fetch) {
  const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": SITE } });
  if (req.method !== "POST") return json({ ok: false }, 405);
  try {
    const form = new URLSearchParams((await req.text()).slice(0, 2000));
    return json(...await unlock({ session: form.get("session") || "", email: (form.get("email") || "").trim().toLowerCase() }, shop, fetcher));
  } catch (e) {
    console.error("premium", e?.name, e?.message);
    return json({ ok: false, why: "error" }, 500);
  }
}

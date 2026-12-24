// Vercel Authentication stands in front of this project. The token Vercel adds to the request proves to Supabase that the live dashboard is asking.
const SOURCE = "https://oubnkwtknojtuxupifes.supabase.co/functions/v1/admin";
export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  // Only the dashboard's own page may delete: another site cannot send this request on the owner's behalf.
  if (req.method === "POST" && req.headers["sec-fetch-site"] !== "same-origin") return res.status(403).json({ ok: false, why: "error" });
  try {
    const forget = req.method === "POST" ? { method: "POST", body: new URLSearchParams({ forget: String(req.body?.forget || "") }) } : {};
    const answer = await fetch(SOURCE, { ...forget, headers: { authorization: "Bearer " + (req.headers["x-vercel-oidc-token"] || "") }, signal: AbortSignal.timeout(25000) });
    res.status(answer.status).setHeader("content-type", "application/json").send(await answer.text());
  } catch (e) {
    console.error("users", e?.name);
    res.status(502).json({ ok: false, why: "error" });
  }
}

// Routes of the wallet function. Card details are used to make the pass and are never stored or logged.
import { applePass, googleLink, newKey, csr, selfSigned, readCard, isPng } from "./pass.mjs";

const text = (body, status = 200, type = "text/plain; charset=utf-8") => new Response(body, { status, headers: { "content-type": type, "cache-control": "no-store" } });
const SORRY = "Картата не можа да се направи. Върни се и опитай пак.\nThe pass could not be made. Go back and try again.";

async function keyRow(keys, id) {
  let row = await keys.get(id);
  if (!row) {
    const private_key = await newKey();
    await keys.add({ id, private_key, ...(id === "google" ? { cert: selfSigned(private_key) } : {}) });
    row = await keys.get(id);
  }
  return row;
}

export async function handle(req, keys, fetcher = fetch) {
  const route = new URL(req.url).pathname.split("/").filter(Boolean).pop();
  try {
    // Both files are public by nature: a signing request and a certificate. The private key never leaves the database.
    if (req.method === "GET" && route === "apple.certSigningRequest") return text(csr((await keyRow(keys, "apple")).private_key), 200, "application/octet-stream");
    if (req.method === "GET" && route === "google.pem") return text((await keyRow(keys, "google")).cert, 200, "application/x-pem-file");
    if (req.method !== "POST" || !["apple", "google"].includes(route)) return text("Not found", 404);

    if (+(req.headers.get("content-length") || 0) > 1.5e6) return text(SORRY, 413);
    const form = await req.formData(), get = k => String(form.get(k) || "");
    const card = readCard(get("c"));
    if (!card) return text(SORRY, 400);
    const row = await keys.get(route), lang = get("lang") === "en" ? "en" : "bg";

    if (route === "google") {
      if (!row?.issuer_id || !row.account) return text(SORRY, 503);
      return new Response(null, { status: 303, headers: { location: await googleLink(card, row, lang, fetcher), "cache-control": "no-store" } });
    }
    if (!row?.cert || !row.chain) return text(SORRY, 503);
    const strip = get("strip"), logo = get("logo");
    if (!isPng(strip, 1125, 432) || (logo && !isPng(logo, 480, 150))) return text(SORRY, 400);
    const id = /^[a-z0-9-]{16,40}$/.test(get("id")) ? get("id") : "";
    return new Response(applePass(card, row, { strip, logo, id, lang }), {
      headers: { "content-type": "application/vnd.apple.pkpass", "content-disposition": 'attachment; filename="intro.pkpass"', "cache-control": "no-store" }
    });
  } catch (e) {
    console.error("wallet", route, e?.name, e?.message);
    return text(SORRY, 500);
  }
}

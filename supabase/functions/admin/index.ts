import { createClient } from "@supabase/supabase-js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { handle } from "./admin.mjs";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// Vercel signs a short-lived token for every run of the dashboard. Only the live dashboard project is let in, so there is no password to leak.
const TEAM = "angel-malevs-projects", ISSUER = "https://oidc.vercel.com/" + TEAM;
const jwks = createRemoteJWKSet(new URL(ISSUER + "/.well-known/jwks"));
const rows = async (query: PromiseLike<{ data: unknown; error: unknown }>) => {
  const { data, error } = await query;
  if (error) throw error;
  return data;
};
Deno.serve(req => handle(req, {
  key: Deno.env.get("STRIPE_READ_KEY"),
  link: "plink_1UqAEPCbs3Hxyb6HZBEwxu4G",
  verify: (token: string) => jwtVerify(token, jwks, { issuer: ISSUER, audience: "https://vercel.com/" + TEAM, subject: `owner:${TEAM}:project:intro-admin:environment:production` }),
  cards: () => rows(db.from("card_counts").select("day, design, lang, paid, n").order("day", { ascending: false }).limit(1000)),
  contacts: () => rows(db.from("contacts").select("id, name, email, phone, design, paid, agreed_at").order("agreed_at", { ascending: false }).limit(1000)),
  forget: (id: string) => rows(db.rpc("forget_contact", { contact_id: id }))
}));

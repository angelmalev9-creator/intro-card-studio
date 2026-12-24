import { createClient } from "@supabase/supabase-js";
import { handle } from "./handler.mjs";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const keys = {
  async get(id: string) {
    const { data, error } = await db.from("wallet_keys").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
  // Never replaces an existing key: the certificate issued for it would stop working.
  async add(row: Record<string, string>) {
    const { error } = await db.from("wallet_keys").upsert(row, { onConflict: "id", ignoreDuplicates: true });
    if (error) throw error;
  }
};
Deno.serve(req => handle(req, keys));

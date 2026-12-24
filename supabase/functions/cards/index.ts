import { createClient } from "@supabase/supabase-js";
import { handle } from "./cards.mjs";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const run = async (name: string, values: Record<string, unknown>) => {
  const { error } = await db.rpc(name, values);
  if (error) throw error;
};
Deno.serve(req => handle(req, run));

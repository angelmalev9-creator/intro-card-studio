import { createClient } from "@supabase/supabase-js";
import { handle } from "./premium.mjs";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// The key can only read Checkout Sessions. It is typed straight into the Supabase secrets and is not in this repository.
const shop = {
  key: Deno.env.get("STRIPE_READ_KEY"),
  link: "plink_1Uq7L6Cbs3Hxyb6HWzUSRffx",
  async count(session: string) {
    const { data, error } = await db.rpc("count_unlock", { session });
    if (error) throw error;
    return data as number;
  }
};
Deno.serve(req => handle(req, shop));

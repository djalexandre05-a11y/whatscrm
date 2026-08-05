import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function inspectEverything() {
  console.log("=== 1. Saved Flows ===");
  const { data: flows, error: flowsErr } = await supabase.from("flows").select("*");
  console.log("Flows count:", flows?.length);
  console.log("Flows data:", JSON.stringify(flows, null, 2));

  console.log("\n=== 2. Recent wa_incoming (Last 10) ===");
  const { data: incoming, error: incErr } = await supabase
    .from("wa_incoming")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);
  console.log("Incoming count:", incoming?.length);
  console.log("Incoming data:", JSON.stringify(incoming, null, 2));

  console.log("\n=== 3. Connected Meta Accounts ===");
  const { data: accounts } = await supabase
    .from("user_meta_accounts")
    .select("id, name, phone_number_id, user_id, active");
  console.log("Accounts:", accounts);
}

inspectEverything();

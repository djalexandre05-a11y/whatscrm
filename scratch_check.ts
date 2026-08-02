import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkColumns() {
  console.log("Checking columns by inserting minimal row...");
  const { data, error } = await supabase.from("flows").insert({
    phone_number_id: "test",
    name: "Test Flow",
    trigger_type: "any_message",
    steps: []
  }).select();

  console.log("Insert result without active:", { data, error });
}

checkColumns();

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.log("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMessages() {
  console.log("Checking wa_incoming for the latest messages...");
  const { data, error } = await supabase
    .from("wa_incoming")
    .select("*")
    .order("received_at", { ascending: false })
    .limit(5);

  if (error) {
    console.error("Error fetching wa_incoming:", error.message);
  } else {
    console.log("Latest 5 messages in wa_incoming:");
    console.log(JSON.stringify(data, null, 2));
  }

  console.log("\nChecking user_meta_accounts...");
  const { data: accData, error: accError } = await supabase
    .from("user_meta_accounts")
    .select("id, name, phone_number_id, active")
    .order("created_at", { ascending: false })
    .limit(5);

  if (accError) {
    console.error("Error fetching user_meta_accounts:", accError.message);
  } else {
    console.log("Latest 5 user_meta_accounts:");
    console.log(JSON.stringify(accData, null, 2));
  }
}

checkMessages();

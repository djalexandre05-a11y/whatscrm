import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { hashKey } from "./sdk-keys.server";

export async function validateSdkKey(
  bearerToken: string,
): Promise<{ userId: string; keyId: string } | null> {
  const hash = hashKey(bearerToken);

  const { data: row, error } = await supabaseAdmin
    .from("sdk_api_keys")
    .select("id, user_id")
    .eq("key_hash", hash)
    .maybeSingle();

  if (error || !row) return null;

  void supabaseAdmin
    .from("sdk_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", row.id)
    .then(() => undefined);

  return { userId: row.user_id, keyId: row.id };
}

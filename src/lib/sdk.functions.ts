import { createServerFn } from "@tanstack/react-start";
import { createHash, randomBytes } from "crypto";

// ── helpers ──────────────────────────────────────────────────────────────────

function hashKey(plain: string): string {
  return createHash("sha256").update(plain).digest("hex");
}

function generateKey(): { plain: string; prefix: string; hash: string } {
  const raw = randomBytes(32).toString("hex");
  const plain = `zf_live_${raw}`;
  const prefix = plain.slice(0, 16); // "zf_live_" + 8 chars
  const hash = hashKey(plain);
  return { plain, prefix, hash };
}

// ── List keys ─────────────────────────────────────────────────────────────────

export const listSdkKeys = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string }) => {
    if (!d.userId) throw new Error("userId obrigatório");
    return d;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("sdk_api_keys")
      .select("id, name, key_prefix, last_used_at, created_at")
      .eq("user_id", data.userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return rows ?? [];
  });

// ── Create key ────────────────────────────────────────────────────────────────

export const createSdkKey = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string; name: string }) => {
    if (!d.userId) throw new Error("userId obrigatório");
    if (!d.name?.trim()) throw new Error("Nome da chave obrigatório");
    return d;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { plain, prefix, hash } = generateKey();

    const { error } = await supabaseAdmin.from("sdk_api_keys").insert({
      user_id: data.userId,
      name: data.name.trim(),
      key_hash: hash,
      key_prefix: prefix,
    });

    if (error) throw new Error(error.message);

    // Retorna a chave em plain text — só desta vez!
    return { plain, prefix };
  });

// ── Revoke key ────────────────────────────────────────────────────────────────

export const revokeSdkKey = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string; keyId: string }) => {
    if (!d.userId || !d.keyId) throw new Error("userId e keyId obrigatórios");
    return d;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("sdk_api_keys")
      .delete()
      .eq("id", data.keyId)
      .eq("user_id", data.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ── Validate key (used by public endpoints) ───────────────────────────────────

export async function validateSdkKey(
  bearerToken: string,
): Promise<{ userId: string; keyId: string } | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const hash = hashKey(bearerToken);

  const { data: row, error } = await supabaseAdmin
    .from("sdk_api_keys")
    .select("id, user_id")
    .eq("key_hash", hash)
    .maybeSingle();

  if (error || !row) return null;

  // Update last_used_at async — don't await to avoid latency
  supabaseAdmin
    .from("sdk_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", row.id)
    .then(() => {});

  return { userId: row.user_id, keyId: row.id };
}

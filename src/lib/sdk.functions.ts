import { createServerFn } from "@tanstack/react-start";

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
    const { generateKey } = await import("./sdk-keys.server");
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

import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/sdk/send-template")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // ── 1. Auth ───────────────────────────────────────────────────────
        const authHeader = request.headers.get("Authorization") ?? "";
        const bearerToken = authHeader.replace(/^Bearer\s+/i, "").trim();

        if (!bearerToken) {
          return Response.json(
            { error: "Unauthorized — Bearer token required" },
            { status: 401 },
          );
        }

        const { validateSdkKey } = await import("@/lib/sdk-auth.server");
        const auth = await validateSdkKey(bearerToken);
        if (!auth) {
          return Response.json(
            { error: "Unauthorized — Invalid API Key" },
            { status: 401 },
          );
        }

        // ── 2. Parse body ─────────────────────────────────────────────────
        let body: any;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        const {
          phone_number_id,
          to,
          template_name,
          language = "pt_BR",
          variables = [],
          components,
        } = body ?? {};

        if (!phone_number_id || !to || !template_name) {
          return Response.json(
            {
              error:
                "Missing required fields: phone_number_id, to, template_name",
            },
            { status: 422 },
          );
        }

        // ── 3. Fetch Meta account ─────────────────────────────────────────
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: acc } = await supabaseAdmin
          .from("user_meta_accounts")
          .select("access_token, phone_number_id")
          .eq("user_id", auth.userId)
          .eq("phone_number_id", phone_number_id)
          .eq("active", true)
          .maybeSingle();

        if (!acc) {
          return Response.json(
            {
              error: `WhatsApp account with phone_number_id "${phone_number_id}" not found or inactive for this API Key.`,
            },
            { status: 404 },
          );
        }

        let accessToken = acc.access_token;
        if (accessToken?.includes(":")) {
          try {
            const { decrypt } = await import("@/lib/whatsapp/encryption");
            accessToken = decrypt(accessToken);
          } catch {
            /* use as-is */
          }
        }

        // ── 4. Build template payload ─────────────────────────────────────
        const to_clean = to.replace(/\D/g, "");
        const GRAPH = "https://graph.facebook.com/v21.0";

        const templatePayload: any = {
          name: template_name,
          language: { code: language },
        };

        // Accept either pre-built components array or simple variables array
        if (components?.length) {
          templatePayload.components = components;
        } else if (variables?.length) {
          templatePayload.components = [
            {
              type: "body",
              parameters: variables.map((v: string) => ({
                type: "text",
                text: String(v),
              })),
            },
          ];
        }

        // ── 5. Send via Meta ──────────────────────────────────────────────
        try {
          const metaRes = await fetch(`${GRAPH}/${phone_number_id}/messages`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: to_clean,
              type: "template",
              template: templatePayload,
            }),
          });

          const metaBody = await metaRes.json().catch(() => ({}));

          if (!metaRes.ok) {
            return Response.json(
              {
                error:
                  metaBody?.error?.message ||
                  `Meta API error (${metaRes.status})`,
              },
              { status: 422 },
            );
          }

          const message_id = metaBody?.messages?.[0]?.id ?? null;

          // Log to inbox (fire-and-forget)
          supabaseAdmin
            .from("wa_incoming")
            .insert({
              phone_number_id,
              from_number: to_clean,
              from_name: "SDK Outbound",
              message_text: `[Template] ${template_name}`,
              wa_message_id: `SDK_TPL_${message_id ?? Date.now()}`,
            })
            .then(() => {});

          return Response.json({ status: "success", message_id });
        } catch (err: any) {
          return Response.json(
            { error: err?.message ?? "Unexpected error" },
            { status: 500 },
          );
        }
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/debug-all")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("wa_incoming")
            .select("phone_number_id, from_name, message_text, received_at")
            .order("received_at", { ascending: false })
            .limit(20);
            
          return new Response(JSON.stringify({ data, error }, null, 2), {
            headers: { "content-type": "application/json" },
          });
        } catch (e: any) {
          return new Response(e.message, { status: 500 });
        }
      },
    },
  },
});

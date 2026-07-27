import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/debug-logs")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("wa_incoming")
            .select("*")
            .eq("phone_number_id", "debug")
            .order("received_at", { ascending: false })
            .limit(10);
            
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

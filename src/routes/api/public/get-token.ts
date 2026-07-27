import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/get-token")({
  server: {
    handlers: {
      GET: async () => {
        return new Response(process.env.META_WEBHOOK_VERIFY_TOKEN || "NO_TOKEN", { status: 200 });
      },
    },
  },
});

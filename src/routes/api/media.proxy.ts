import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/media/proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const targetUrl = url.searchParams.get("url");
        const apiKey = url.searchParams.get("apiKey");

        if (!targetUrl) {
          return new Response("Missing url parameter", { status: 400 });
        }

        try {
          const headers: Record<string, string> = {};
          if (apiKey) {
            headers["Authorization"] = `Bearer ${apiKey}`;
          }

          const response = await fetch(targetUrl, { headers });
          
          if (!response.ok) {
            return new Response(`Failed to fetch media: ${response.statusText}`, { status: response.status });
          }

          const contentType = response.headers.get("content-type");
          
          const responseHeaders = new Headers();
          if (contentType) responseHeaders.set("Content-Type", contentType);
          responseHeaders.set("Cache-Control", "public, max-age=86400"); // Cache for 24 hours

          return new Response(response.body, {
            status: 200,
            headers: responseHeaders,
          });
        } catch (error: any) {
          return new Response(`Error proxying media: ${error.message}`, { status: 500 });
        }
      },
    }
  }
});

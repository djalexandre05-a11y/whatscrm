import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/media/proxy")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const targetUrl = url.searchParams.get("url");
        const apiKey = url.searchParams.get("apiKey");
        const metaToken = url.searchParams.get("metaToken");

        if (!targetUrl) {
          return new Response("Missing url parameter", { status: 400 });
        }

        try {
          const headers: Record<string, string> = {};

          // Only append Zernio API key if it's a Zernio API URL
          // If it's a direct S3 or Google Storage URL, sending the Authorization header will cause a 400 Bad Request
          try {
            const parsedTarget = new URL(targetUrl);
            if (
              apiKey &&
              (parsedTarget.hostname === "zernio.com" || parsedTarget.hostname === "api.zernio.com")
            ) {
              headers["Authorization"] = `Bearer ${apiKey}`;
            } else if (
              metaToken &&
              (parsedTarget.hostname.includes("fbcdn.net") || parsedTarget.hostname.includes("facebook.com"))
            ) {
              headers["Authorization"] = `Bearer ${metaToken}`;
            }
          } catch (e) {
            // ignore
          }

          const response = await fetch(targetUrl, { headers });

          if (!response.ok) {
            return new Response(`Failed to fetch media: ${response.statusText}`, {
              status: response.status,
            });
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
    },
  },
});

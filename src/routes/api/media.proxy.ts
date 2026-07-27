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

          // Forward Range header for video/audio streaming support
          const rangeHeader = request.headers.get("Range") || request.headers.get("range");
          if (rangeHeader) {
            headers["Range"] = rangeHeader;
          }

          // Only append Zernio API key if it's a Zernio API URL
          // If it's a direct S3 or Google Storage URL, sending the Authorization header will cause a 400 Bad Request
          try {
            const parsedTarget = new URL(targetUrl);
            let finalMetaToken = metaToken;

            if (finalMetaToken && finalMetaToken.includes(":")) {
              const { decrypt } = await import("@/lib/whatsapp/encryption");
              try {
                finalMetaToken = decrypt(finalMetaToken);
              } catch (e) {
                console.error("Failed to decrypt metaToken in proxy", e);
              }
            }

            if (
              apiKey &&
              (parsedTarget.hostname === "zernio.com" || parsedTarget.hostname === "api.zernio.com")
            ) {
              headers["Authorization"] = `Bearer ${apiKey}`;
            } else if (
              finalMetaToken &&
              (parsedTarget.hostname.includes("fbcdn.net") ||
                parsedTarget.hostname.includes("facebook.com") ||
                parsedTarget.hostname.includes("fbsbx.com") ||
                parsedTarget.hostname.includes("whatsapp.net"))
            ) {
              headers["Authorization"] = `Bearer ${finalMetaToken}`;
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

          const responseHeaders = new Headers();
          const contentType = response.headers.get("content-type");
          if (contentType) responseHeaders.set("Content-Type", contentType);

          const contentRange = response.headers.get("content-range");
          if (contentRange) responseHeaders.set("Content-Range", contentRange);

          const contentLength = response.headers.get("content-length");
          if (contentLength) responseHeaders.set("Content-Length", contentLength);

          const acceptRanges = response.headers.get("accept-ranges");
          if (acceptRanges) responseHeaders.set("Accept-Ranges", acceptRanges);

          responseHeaders.set("Cache-Control", "public, max-age=86400"); // Cache for 24 hours

          return new Response(response.body, {
            status: response.status, // usually 206 if Range was sent, else 200
            headers: responseHeaders,
          });
        } catch (error: any) {
          return new Response(`Error proxying media: ${error.message}`, { status: 500 });
        }
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";

const uploadSchema = z.object({
  dataUrl: z.string().min(32).max(3_000_000),
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/vendor-media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const id = url.searchParams.get("id") ?? "";
        const { readVendorImage } = await import("@/lib/vendor-media.server");
        const found = await readVendorImage(id);
        if (!found) {
          return new Response("Image introuvable", { status: 404 });
        }
        return new Response(new Uint8Array(found.buf), {
          status: 200,
          headers: {
            "Content-Type": found.mime,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
          },
        });
      },
      POST: async ({ request }) => {
        const { storeVendorImageFromDataUrl, verifyVendorUploadAuth } = await import(
          "@/lib/vendor-media.server"
        );
        const authorized = await verifyVendorUploadAuth(request.headers.get("authorization"));
        if (!authorized) {
          return jsonResponse({ error: "Connexion vendeur requise pour publier une photo." }, 401);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "Requête JSON invalide." }, 400);
        }

        const parsed = uploadSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse({ error: "Image manquante ou trop volumineuse (max 2 Mo)." }, 400);
        }

        const stored = await storeVendorImageFromDataUrl(parsed.data.dataUrl);
        if (!stored.ok) {
          return jsonResponse({ error: stored.error }, stored.status);
        }
        return jsonResponse({ url: stored.url }, 201);
      },
    },
  },
});

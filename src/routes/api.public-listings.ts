import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";

const createListingSchema = z.object({
  shopName: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(1).max(60),
  price: z.number().finite().min(0),
  currency: z.string().trim().min(1).max(10).default("CDF"),
  stock: z.number().int().min(0).max(9999),
  ram: z.string().trim().max(32).optional(),
  memory: z.string().trim().max(32).optional(),
  camera: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1000).optional(),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((val) => {
      if (val.startsWith("/api/vendor-media?id=")) return true;
      try {
        return new URL(val).protocol === "https:";
      } catch {
        return false;
      }
    }, "Lien photo invalide"),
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

export const Route = createFileRoute("/api/public-listings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const id = url.searchParams.get("id");
        const ownerId = url.searchParams.get("ownerId") || undefined;
        const { getPublicListingById, listPublicListings } = await import(
          "@/lib/public-listings.server"
        );
        if (id) {
          const item = await getPublicListingById(id);
          if (!item) return jsonResponse({ error: "Article introuvable." }, 404);
          return jsonResponse({ item }, 200);
        }
        const items = await listPublicListings(ownerId);
        return jsonResponse({ items }, 200);
      },
      POST: async ({ request }) => {
        const { verifyUserIdentity } = await import("@/lib/vendor-media.server");
        const identity = await verifyUserIdentity(request.headers.get("authorization"));
        if (!identity) {
          return jsonResponse({ error: "Connexion requise pour publier une marchandise." }, 401);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "Requête JSON invalide." }, 400);
        }

        const parsed = createListingSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse({ error: "Données de marchandise invalides." }, 400);
        }

        const { createPublicListing } = await import("@/lib/public-listings.server");
        const item = await createPublicListing(identity.uid, parsed.data);
        return jsonResponse({ item }, 201);
      },
      DELETE: async ({ request }) => {
        const { verifyUserIdentity } = await import("@/lib/vendor-media.server");
        const identity = await verifyUserIdentity(request.headers.get("authorization"));
        if (!identity) {
          return jsonResponse({ error: "Connexion requise." }, 401);
        }

        const url = new URL(request.url);
        const id = url.searchParams.get("id") ?? "";
        if (!id) return jsonResponse({ error: "Identifiant manquant." }, 400);

        const { deletePublicListing } = await import("@/lib/public-listings.server");
        const res = await deletePublicListing(id, identity.uid, identity.provider === "admin");
        if (!res.ok) return jsonResponse({ error: res.error }, res.status);
        return jsonResponse({ ok: true }, 200);
      },
    },
  },
});

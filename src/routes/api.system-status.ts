import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";

const updateSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().max(300).optional(),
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

export const Route = createFileRoute("/api/system-status")({
  server: {
    handlers: {
      GET: async () => {
        const { getServerSystemStatus } = await import("@/lib/admin-auth.server");
        return jsonResponse(getServerSystemStatus(), 200);
      },
      POST: async ({ request }) => {
        const { updateServerSystemStatus, verifyAdminBearerToken } = await import(
          "@/lib/admin-auth.server"
        );
        const authorized = verifyAdminBearerToken(request.headers.get("authorization"));
        if (!authorized) {
          return jsonResponse({ error: "Authentification administrateur requise." }, 401);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "Requête JSON invalide." }, 400);
        }

        const parsed = updateSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse({ error: "Données de statut invalides." }, 400);
        }

        const updated = updateServerSystemStatus(parsed.data.isActive, parsed.data.reason);
        return jsonResponse(updated, 200);
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { z } from "zod";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("claim"),
    password: z.string().min(8).max(128),
  }),
  z.object({
    action: z.literal("login"),
    password: z.string().min(1).max(128),
  }),
  z.object({
    action: z.literal("change"),
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  }),
]);

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/admin-auth")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { getAdminAuthMeta } = await import("@/lib/admin-auth.server");
        const meta = getAdminAuthMeta(request.headers.get("authorization"));
        return jsonResponse(meta, 200);
      },
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return jsonResponse({ error: "Requête JSON invalide." }, 400);
        }

        const parsed = postSchema.safeParse(raw);
        if (!parsed.success) {
          return jsonResponse(
            { error: "Le mot de passe doit contenir au moins 8 caractères." },
            400,
          );
        }

        const {
          authenticateAdminPassword,
          changeAdminPassword,
          claimAdminPassword,
        } = await import("@/lib/admin-auth.server");

        const payload = parsed.data;
        if (payload.action === "claim") {
          const result = claimAdminPassword(payload.password);
          if (!result.ok) return jsonResponse({ error: result.error }, result.status);
          return jsonResponse({ token: result.token }, 201);
        }

        if (payload.action === "login") {
          const result = authenticateAdminPassword(payload.password);
          if (!result.ok) return jsonResponse({ error: result.error }, result.status);
          return jsonResponse({ token: result.token }, 200);
        }

        const result = changeAdminPassword(
          request.headers.get("authorization"),
          payload.currentPassword,
          payload.newPassword,
        );
        if (!result.ok) return jsonResponse({ error: result.error }, result.status);
        return jsonResponse({ ok: true }, 200);
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const bodySchema = z.object({
  token: z.string().min(24).max(200),
  name: z.string().trim().min(3).max(200),
  signature: z.string().min(100).max(400000),
});

/**
 * Registra a assinatura digital do cliente a partir do link público,
 * capturando IP e navegador para a trilha de auditoria.
 */
export const Route = createFileRoute("/api/public/budget-sign")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "invalid_input" }, { status: 400 });
        }

        if (!parsed.signature.startsWith("data:image/png;base64,")) {
          return Response.json({ error: "invalid_signature" }, { status: 400 });
        }

        const ip =
          request.headers.get("cf-connecting-ip") ??
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          null;
        const userAgent = request.headers.get("user-agent");

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await (supabaseAdmin as any).rpc("sign_budget_by_token", {
          _token: parsed.token,
          _name: parsed.name,
          _signature: parsed.signature,
          _user_agent: userAgent,
          _ip: ip,
        });

        if (error) return Response.json({ error: "server_error" }, { status: 500 });
        if (data?.error) return Response.json({ error: data.error }, { status: 409 });
        return Response.json({ ok: true });
      },
    },
  },
});

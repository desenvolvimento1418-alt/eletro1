import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const schema = z.object({
  userId: z.string().uuid(),
  budgetId: z.string().uuid(),
  eventType: z.enum(["viewed", "approved", "rejected"]),
  budgetTitle: z.string().max(300).optional(),
  clientName: z.string().max(200).nullable().optional(),
  clientPhone: z.string().max(40).nullable().optional(),
  grandTotal: z.number().finite().optional(),
  reason: z.string().max(1000).nullable().optional(),
});

export const Route = createFileRoute("/api/public/budget-notify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid body", { status: 400 });
        }
        const parsed = schema.safeParse(body);
        if (!parsed.success) return new Response("Invalid payload", { status: 400 });
        const p = parsed.data;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // O orçamento precisa existir e pertencer ao usuário informado.
        const { data: budget } = await supabaseAdmin
          .from("budgets")
          .select("id,user_id")
          .eq("id", p.budgetId)
          .maybeSingle();
        if (!budget || budget.user_id !== p.userId) {
          return new Response("Not found", { status: 404 });
        }

        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("webhook_url,notify_whatsapp_enabled")
          .eq("id", p.userId)
          .maybeSingle();

        const url = profile?.webhook_url;
        if (url && profile?.notify_whatsapp_enabled !== false) {
          try {
            await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                event: p.eventType,
                budget_id: p.budgetId,
                budget_title: p.budgetTitle ?? null,
                client_name: p.clientName ?? null,
                client_phone: p.clientPhone ?? null,
                grand_total: p.grandTotal ?? null,
                reason: p.reason ?? null,
                at: new Date().toISOString(),
              }),
            });
          } catch {
            // webhook externo indisponível — evento já está no histórico
          }
        }

        return Response.json({ ok: true });
      },
    },
  },
});

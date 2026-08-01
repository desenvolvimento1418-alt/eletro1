import { supabase } from "@/integrations/supabase/client";

export type NotificationEvent = {
  id: string;
  budgetId: string;
  eventType: string;
  actor: string;
  metadata: any;
  createdAt: string;
  budgetTitle: string;
  budgetStatus: string;
  clientId: string | null;
  clientName: string;
  projectId: string | null;
  projectName: string;
  note: string | null;
};

export const NOTIFICATION_META: Record<string, { icon: string; label: string }> = {
  approved: { icon: "✅", label: "Cliente aprovou orçamento" },
  signed: { icon: "✍️", label: "Cliente assinou digitalmente" },
  change_requested: { icon: "✎", label: "Cliente solicitou alteração" },
  rejected: { icon: "❌", label: "Cliente reprovou orçamento" },
  viewed: { icon: "👁", label: "Cliente visualizou orçamento" },
  sent: { icon: "📤", label: "Orçamento enviado ao cliente" },
  new_version: { icon: "🔄", label: "Orçamento atualizado" },
  updated: { icon: "🔄", label: "Orçamento atualizado" },
  created: { icon: "📝", label: "Orçamento criado" },
  revoked: { icon: "🚫", label: "Link do orçamento revogado" },
  cancelled: { icon: "🚫", label: "Orçamento cancelado" },
};

export const BUDGET_STATUS_LABELS: Record<string, string> = {
  rascunho: "Rascunho",
  enviado: "Enviado",
  visualizado: "Visualizado",
  aprovado: "Aprovado",
  recusado: "Reprovado",
  cancelado: "Cancelado",
  finalizado: "Finalizado",
};

export type NotificationFilter =
  | "todos"
  | "aprovados"
  | "assinados"
  | "reprovados"
  | "alteracoes"
  | "visualizados"
  | "pendentes";

export function eventCategory(ev: NotificationEvent): NotificationFilter {
  if (ev.eventType === "approved") return "aprovados";
  if (ev.eventType === "signed") return "assinados";
  if (ev.eventType === "rejected") return "reprovados";
  if (ev.eventType === "change_requested") return "alteracoes";
  if (ev.eventType === "viewed") return "visualizados";
  return "pendentes";
}

/** Aguardando resposta: enviado/visualizado sem decisão do cliente. */
export function isAwaitingAnswer(ev: NotificationEvent) {
  return ev.budgetStatus === "enviado" || ev.budgetStatus === "visualizado";
}

export async function fetchNotifications(): Promise<NotificationEvent[]> {
  const { data: events, error } = await supabase
    .from("budget_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  const rows = (events ?? []) as any[];
  if (rows.length === 0) return [];

  const budgetIds = Array.from(new Set(rows.map((r) => r.budget_id))).filter(Boolean);
  const { data: budgets } = await supabase
    .from("budgets")
    .select("id,title,status,client_id,project_id,rejection_reason")
    .in("id", budgetIds);
  const bMap = new Map((budgets ?? []).map((b: any) => [b.id, b]));

  const clientIds = Array.from(
    new Set((budgets ?? []).map((b: any) => b.client_id).filter(Boolean))
  );
  const projectIds = Array.from(
    new Set((budgets ?? []).map((b: any) => b.project_id).filter(Boolean))
  );

  const [clientsRes, projectsRes] = await Promise.all([
    clientIds.length
      ? supabase.from("clients").select("id,name").in("id", clientIds)
      : Promise.resolve({ data: [] as any[] }),
    projectIds.length
      ? supabase.from("projects").select("id,name").in("id", projectIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const cMap = new Map((clientsRes.data ?? []).map((c: any) => [c.id, c.name]));
  const pMap = new Map((projectsRes.data ?? []).map((p: any) => [p.id, p.name]));

  return rows.map((r) => {
    const b = bMap.get(r.budget_id) as any;
    const note =
      r.metadata?.reason ??
      r.metadata?.note ??
      (r.event_type === "rejected" ? b?.rejection_reason ?? null : null);
    return {
      id: r.id,
      budgetId: r.budget_id,
      eventType: r.event_type,
      actor: r.actor,
      metadata: r.metadata,
      createdAt: r.created_at,
      budgetTitle: b?.title ?? "Orçamento",
      budgetStatus: b?.status ?? "rascunho",
      clientId: b?.client_id ?? null,
      clientName: (b?.client_id && cMap.get(b.client_id)) || "Sem cliente",
      projectId: b?.project_id ?? null,
      projectName: (b?.project_id && pMap.get(b.project_id)) || b?.title || "Sem projeto",
      note: typeof note === "string" && note.trim() ? note : null,
    };
  });
}

export type DispatchPayload = {
  eventType: "viewed" | "approved" | "rejected" | "signed" | "change_requested";
  budgetId: string;
  budgetTitle: string;
  clientName?: string | null;
  clientPhone?: string | null;
  grandTotal?: number;
  reason?: string | null;
};

/**
 * Best-effort: avisa o profissional (webhook configurado no perfil) que o
 * cliente interagiu com o orçamento. Nunca lança erro para o cliente.
 */
export async function dispatchBudgetNotification(
  userId: string,
  payload: DispatchPayload
) {
  try {
    await fetch("/api/public/budget-notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...payload }),
      keepalive: true,
    });
  } catch {
    // silencioso: notificação é secundária ao fluxo do cliente
  }
}

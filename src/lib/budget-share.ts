import { supabase } from "@/integrations/supabase/client";

function randomToken(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("") +
    Math.random().toString(36).slice(2, 8);
}

export function buildShareUrl(token: string) {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/orcamento/${token}`;
}

export async function generateShareToken(
  budgetId: string,
  expiresInDays?: number | null
) {
  const user = (await supabase.auth.getUser()).data.user!;
  const token = randomToken();
  const patch: Record<string, any> = {
    share_token: token,
    token_revoked: false,
    token_expires_at: expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 3600 * 1000).toISOString()
      : null,
    status: "enviado",
    sent_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("budgets").update(patch as any).eq("id", budgetId);
  if (error) throw error;
  await supabase.from("budget_events").insert({
    budget_id: budgetId,
    user_id: user.id,
    event_type: "sent",
    actor: "professional",
    metadata: { token_expires_at: patch.token_expires_at },
  } as any);
  return token;
}

export async function revokeShareToken(budgetId: string) {
  const user = (await supabase.auth.getUser()).data.user!;
  const { error } = await supabase
    .from("budgets")
    .update({ token_revoked: true } as any)
    .eq("id", budgetId);
  if (error) throw error;
  await supabase.from("budget_events").insert({
    budget_id: budgetId,
    user_id: user.id,
    event_type: "revoked",
    actor: "professional",
  } as any);
}

export async function cancelBudget(budgetId: string) {
  const user = (await supabase.auth.getUser()).data.user!;
  const { error } = await supabase
    .from("budgets")
    .update({ status: "cancelado", token_revoked: true } as any)
    .eq("id", budgetId);
  if (error) throw error;
  await supabase.from("budget_events").insert({
    budget_id: budgetId,
    user_id: user.id,
    event_type: "cancelled",
    actor: "professional",
  } as any);
}

export type BudgetEvent = {
  id: string;
  budget_id: string;
  event_type: string;
  actor: string;
  metadata: any;
  created_at: string;
};

export const EVENT_LABELS: Record<string, string> = {
  created: "Orçamento criado",
  sent: "Link enviado ao cliente",
  viewed: "Orçamento visualizado pelo cliente",
  approved: "Orçamento aprovado pelo cliente",
  rejected: "Orçamento reprovado pelo cliente",
  revoked: "Link revogado",
  cancelled: "Orçamento cancelado",
  new_version: "Nova versão criada",
};

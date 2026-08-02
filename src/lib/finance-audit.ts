import { supabase } from "@/integrations/supabase/client";

export type FinanceAuditInput = {
  projectId?: string | null;
  entity: "payment" | "expense" | "receivable";
  entityId?: string | null;
  action: "create" | "update" | "delete";
  field?: string | null;
  oldValue?: string | number | null;
  newValue?: string | number | null;
  metadata?: Record<string, unknown>;
};

const ENTITY_LABEL: Record<FinanceAuditInput["entity"], string> = {
  payment: "Pagamento",
  expense: "Despesa",
  receivable: "Previsão de recebimento",
};

const ACTION_LABEL: Record<FinanceAuditInput["action"], string> = {
  create: "cadastrado",
  update: "alterado",
  delete: "excluído",
};

export const auditEntityLabel = (e: string) => ENTITY_LABEL[e as FinanceAuditInput["entity"]] ?? e;
export const auditActionLabel = (a: string) => ACTION_LABEL[a as FinanceAuditInput["action"]] ?? a;

/**
 * Registra uma alteração financeira (quem, quando, valor anterior e novo).
 * Falhas de auditoria nunca bloqueiam a operação principal.
 */
export async function logFinanceChange(input: FinanceAuditInput) {
  try {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) return;
    const actorName =
      (auth.user?.user_metadata as any)?.full_name || auth.user?.email || "Usuário";
    await supabase.from("finance_audit_log").insert({
      user_id: uid,
      project_id: input.projectId ?? null,
      entity: input.entity,
      entity_id: input.entityId ?? null,
      action: input.action,
      field: input.field ?? null,
      old_value: input.oldValue == null ? null : String(input.oldValue),
      new_value: input.newValue == null ? null : String(input.newValue),
      actor_name: actorName,
      metadata: (input.metadata ?? {}) as any,
    });
  } catch {
    /* auditoria é best-effort */
  }
}

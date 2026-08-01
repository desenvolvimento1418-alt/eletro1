import { supabase } from "@/integrations/supabase/client";

/* ------------------------------------------------------------------ */
/* STATUS                                                              */
/* ------------------------------------------------------------------ */

export type BudgetStatus =
  | "rascunho"
  | "em_elaboracao"
  | "enviado"
  | "visualizado"
  | "em_negociacao"
  | "revisao_solicitada"
  | "aprovado"
  | "assinado"
  | "recusado"
  | "cancelado"
  | "concluido";

export const BUDGET_STATUS_FLOW: {
  value: BudgetStatus;
  label: string;
  icon: string;
  className: string;
}[] = [
  { value: "rascunho", label: "Rascunho", icon: "📝", className: "bg-muted text-muted-foreground" },
  { value: "em_elaboracao", label: "Em elaboração", icon: "🛠️", className: "bg-muted text-muted-foreground" },
  { value: "enviado", label: "Enviado ao cliente", icon: "📤", className: "bg-primary/10 text-primary" },
  { value: "visualizado", label: "Visualizado pelo cliente", icon: "👁", className: "bg-primary/10 text-primary" },
  { value: "em_negociacao", label: "Em negociação", icon: "🤝", className: "bg-warning/15 text-warning" },
  { value: "revisao_solicitada", label: "Revisão solicitada", icon: "✎", className: "bg-warning/15 text-warning" },
  { value: "aprovado", label: "Aprovado", icon: "✅", className: "bg-success/15 text-success" },
  { value: "assinado", label: "Assinado", icon: "✍️", className: "bg-success/25 text-success" },
  { value: "recusado", label: "Reprovado", icon: "❌", className: "bg-destructive/15 text-destructive" },
  { value: "cancelado", label: "Cancelado", icon: "🚫", className: "bg-muted text-muted-foreground" },
  { value: "concluido", label: "Concluído", icon: "🏁", className: "bg-success/15 text-success" },
];

const STATUS_MAP = new Map(BUDGET_STATUS_FLOW.map((s) => [s.value, s]));

export function statusMeta(status?: string | null) {
  return (
    STATUS_MAP.get((status ?? "") as BudgetStatus) ?? {
      value: (status ?? "rascunho") as BudgetStatus,
      label: status ?? "Rascunho",
      icon: "•",
      className: "bg-muted text-muted-foreground",
    }
  );
}

/** Assinado ou concluído: documento fechado, exige nova versão para editar. */
export function isSigned(status?: string | null) {
  return status === "assinado" || status === "concluido";
}

/** Congelado: já foi para o cliente — edição direta desaconselhada. */
export function isFrozen(status?: string | null) {
  return ["enviado", "visualizado", "em_negociacao", "revisao_solicitada", "aprovado", "assinado", "concluido"].includes(
    status ?? "",
  );
}

/* ------------------------------------------------------------------ */
/* EVENTOS / LINHA DO TEMPO                                            */
/* ------------------------------------------------------------------ */

export const TIMELINE_LABELS: Record<string, { icon: string; label: string }> = {
  created: { icon: "🆕", label: "Orçamento criado" },
  status_changed: { icon: "🔁", label: "Status alterado" },
  sent: { icon: "📤", label: "Enviado ao cliente" },
  viewed: { icon: "👁", label: "Cliente visualizou" },
  change_requested: { icon: "✎", label: "Cliente solicitou alteração" },
  approved: { icon: "✅", label: "Cliente aprovou" },
  signed: { icon: "✍️", label: "Cliente assinou digitalmente" },
  rejected: { icon: "❌", label: "Cliente reprovou" },
  revoked: { icon: "🔗", label: "Link revogado" },
  cancelled: { icon: "🚫", label: "Orçamento cancelado" },
  new_version: { icon: "🔄", label: "Nova versão criada" },
};

export function timelineMeta(eventType: string) {
  return TIMELINE_LABELS[eventType] ?? { icon: "•", label: eventType };
}

export async function logBudgetEvent(
  budgetId: string,
  eventType: string,
  metadata: Record<string, any> = {},
  actor: "professional" | "client" = "professional",
) {
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) return;
  await supabase.from("budget_events").insert({
    budget_id: budgetId,
    user_id: user.id,
    event_type: eventType,
    actor,
    metadata,
  } as any);
}

/* ------------------------------------------------------------------ */
/* VERSÕES                                                             */
/* ------------------------------------------------------------------ */

export type BudgetVersion = {
  id: string;
  title: string;
  version: number;
  status: string;
  grand_total: number;
  created_at: string;
  sent_at: string | null;
  approved_at: string | null;
  signed_at: string | null;
  signature_name: string | null;
  rejection_reason: string | null;
  change_request: string | null;
  root_budget_id: string | null;
  parent_budget_id: string | null;
  project_id: string | null;
  client_id: string | null;
};

const VERSION_COLUMNS =
  "id,title,version,status,grand_total,created_at,sent_at,approved_at,signed_at,signature_name,rejection_reason,change_request,root_budget_id,parent_budget_id,project_id,client_id";

/** Todas as versões da mesma família (V1, V2, V3...) ordenadas. */
export async function fetchBudgetVersions(budgetId: string): Promise<BudgetVersion[]> {
  const { data: current, error } = await supabase
    .from("budgets")
    .select(VERSION_COLUMNS)
    .eq("id", budgetId)
    .maybeSingle();
  if (error || !current) return [];
  const root = (current as any).root_budget_id ?? current.id;

  const { data } = await supabase
    .from("budgets")
    .select(VERSION_COLUMNS)
    .or(`root_budget_id.eq.${root},id.eq.${root}`)
    .order("version", { ascending: true });

  return ((data ?? []) as any[]) as BudgetVersion[];
}

/** Todas as versões vinculadas a um projeto, agrupadas por família. */
export async function fetchProjectVersions(projectId: string): Promise<BudgetVersion[]> {
  const { data } = await supabase
    .from("budgets")
    .select(VERSION_COLUMNS)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  return ((data ?? []) as any[]) as BudgetVersion[];
}

/* ------------------------------------------------------------------ */
/* COMPARAÇÃO ENTRE VERSÕES                                            */
/* ------------------------------------------------------------------ */

export type DiffItem = {
  key: string;
  description: string;
  kind: string;
  unit: string;
  type: "added" | "removed" | "changed";
  oldQuantity?: number;
  newQuantity?: number;
  oldUnitPrice?: number;
  newUnitPrice?: number;
  oldTotal?: number;
  newTotal?: number;
};

export type VersionDiff = {
  added: DiffItem[];
  removed: DiffItem[];
  changed: DiffItem[];
  oldTotal: number;
  newTotal: number;
};

const itemKey = (it: any) => `${it.item_kind}::${String(it.description ?? "").trim().toLowerCase()}`;

export function diffBudgetItems(oldItems: any[], newItems: any[]): VersionDiff {
  const oldMap = new Map(oldItems.map((it) => [itemKey(it), it]));
  const newMap = new Map(newItems.map((it) => [itemKey(it), it]));

  const added: DiffItem[] = [];
  const removed: DiffItem[] = [];
  const changed: DiffItem[] = [];

  for (const [key, it] of newMap) {
    if (!oldMap.has(key)) {
      added.push({
        key,
        description: it.description,
        kind: it.item_kind,
        unit: it.unit,
        type: "added",
        newQuantity: Number(it.quantity),
        newUnitPrice: Number(it.unit_price),
        newTotal: Number(it.total),
      });
    }
  }

  for (const [key, it] of oldMap) {
    if (!newMap.has(key)) {
      removed.push({
        key,
        description: it.description,
        kind: it.item_kind,
        unit: it.unit,
        type: "removed",
        oldQuantity: Number(it.quantity),
        oldUnitPrice: Number(it.unit_price),
        oldTotal: Number(it.total),
      });
      continue;
    }
    const nv = newMap.get(key)!;
    const qChanged = Number(it.quantity) !== Number(nv.quantity);
    const pChanged = Number(it.unit_price) !== Number(nv.unit_price);
    if (qChanged || pChanged) {
      changed.push({
        key,
        description: it.description,
        kind: it.item_kind,
        unit: it.unit,
        type: "changed",
        oldQuantity: Number(it.quantity),
        newQuantity: Number(nv.quantity),
        oldUnitPrice: Number(it.unit_price),
        newUnitPrice: Number(nv.unit_price),
        oldTotal: Number(it.total),
        newTotal: Number(nv.total),
      });
    }
  }

  const sum = (arr: any[]) => arr.reduce((acc, it) => acc + Number(it.total || 0), 0);
  return { added, removed, changed, oldTotal: sum(oldItems), newTotal: sum(newItems) };
}

export async function fetchItemsForBudgets(ids: string[]) {
  const { data } = await supabase.from("budget_items").select("*").in("budget_id", ids);
  const map: Record<string, any[]> = {};
  for (const id of ids) map[id] = [];
  for (const it of (data ?? []) as any[]) (map[it.budget_id] ||= []).push(it);
  return map;
}

/* ------------------------------------------------------------------ */
/* CRIAÇÃO DE NOVA VERSÃO                                              */
/* ------------------------------------------------------------------ */

/**
 * Duplica o orçamento em uma nova versão (V+1), preservando integralmente a
 * versão anterior (inclusive a assinatura, que permanece no histórico).
 */
export async function createBudgetVersion(sourceId: string): Promise<string> {
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) throw new Error("Sessão expirada. Entre novamente.");

  const { data: src, error: srcErr } = await supabase
    .from("budgets")
    .select("*")
    .eq("id", sourceId)
    .single();
  if (srcErr || !src) throw srcErr ?? new Error("Orçamento não encontrado.");

  const root = (src as any).root_budget_id ?? src.id;

  const { data: family } = await supabase
    .from("budgets")
    .select("version")
    .or(`root_budget_id.eq.${root},id.eq.${root}`);
  const nextVersion =
    Math.max(...[(src as any).version ?? 1, ...((family ?? []) as any[]).map((f) => Number(f.version) || 1)]) + 1;

  const { data: newB, error: insErr } = await supabase
    .from("budgets")
    .insert({
      user_id: user.id,
      project_id: src.project_id || null,
      client_id: src.client_id || null,
      title: src.title,
      version: nextVersion,
      status: "rascunho",
      kind: src.kind,
      root_budget_id: root,
      parent_budget_id: src.id,
      materials_total: src.materials_total,
      services_total: src.services_total,
      grand_total: src.grand_total,
      discount_type: src.discount_type,
      discount_value: src.discount_value,
      extra_cost: src.extra_cost,
      extra_cost_label: src.extra_cost_label,
      payment_terms: src.payment_terms,
      observations: src.observations,
      validity_days: src.validity_days,
    } as any)
    .select("id")
    .single();
  if (insErr || !newB) throw insErr ?? new Error("Erro ao criar nova versão.");

  const { data: items } = await supabase.from("budget_items").select("*").eq("budget_id", sourceId);
  if (items && items.length > 0) {
    await supabase.from("budget_items").insert(
      (items as any[]).map((it) => ({
        user_id: user.id,
        budget_id: newB.id,
        item_kind: it.item_kind,
        ref_id: it.ref_id,
        description: it.description,
        unit: it.unit,
        quantity: it.quantity,
        unit_price: it.unit_price,
        total: it.total,
        origin: it.origin ?? "manual",
        sort_order: it.sort_order,
        supplied_by: it.supplied_by,
      })),
    );
  }

  // A versão anterior é preservada: só o link público é invalidado.
  await supabase.from("budgets").update({ token_revoked: true } as any).eq("id", sourceId);

  await logBudgetEvent(sourceId, "new_version", {
    new_budget_id: newB.id,
    new_version: nextVersion,
    from_status: src.status,
  });
  await logBudgetEvent(newB.id, "created", { from_budget_id: sourceId, version: nextVersion });

  return newB.id;
}

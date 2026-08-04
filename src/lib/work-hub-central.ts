import { supabase as supabaseClient } from "@/integrations/supabase/client";

const supabase = supabaseClient as any;

/**
 * Central da Obra — ciclo completo:
 * Cliente → Orçamento → Aprovação → Projeto/Obra → Execução → Financeiro → Finalização.
 *
 * Este módulo concentra as regras de anti-duplicidade e a conversão de
 * orçamento aprovado em projeto/obra, sempre reaproveitando registros existentes.
 */

export const APPROVED_BUDGET_STATUSES = ["aprovado", "assinado", "concluido", "finalizado"];

export const isApprovedBudget = (status?: string | null) =>
  APPROVED_BUDGET_STATUSES.includes(String(status ?? "").toLowerCase());

/* ------------------------- Anti-duplicidade ------------------------- */

const onlyDigits = (v?: string | null) => String(v ?? "").replace(/\D/g, "");
export const normalizeName = (v?: string | null) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

export type ClientLike = {
  id: string;
  name: string;
  phone?: string | null;
  whatsapp?: string | null;
  document?: string | null;
  address?: string | null;
};

/** Encontra um cliente já cadastrado equivalente (nome, telefone ou documento). */
export function findDuplicateClient(
  clients: ClientLike[],
  candidate: { name?: string | null; phone?: string | null; document?: string | null }
): ClientLike | null {
  const doc = onlyDigits(candidate.document);
  const phone = onlyDigits(candidate.phone);
  const name = normalizeName(candidate.name);

  return (
    clients.find((c) => doc.length >= 11 && onlyDigits(c.document) === doc) ??
    clients.find((c) => phone.length >= 10 && (onlyDigits(c.phone) === phone || onlyDigits(c.whatsapp) === phone)) ??
    clients.find((c) => name.length >= 3 && normalizeName(c.name) === name) ??
    null
  );
}

/** Cria o cliente apenas se não existir equivalente; caso contrário reaproveita. */
export async function ensureClient(candidate: {
  name: string;
  phone?: string;
  document?: string;
  address?: string;
}): Promise<{ id: string; reused: boolean }> {
  const user = (await supabase.auth.getUser()).data.user!;
  const { data: existing } = await supabase
    .from("clients")
    .select("id,name,phone,whatsapp,document,address");

  const dup = findDuplicateClient((existing ?? []) as ClientLike[], candidate);
  if (dup) {
    // Não duplica: apenas completa dados que ainda estavam vazios.
    const patch: Record<string, string> = {};
    if (!dup.phone && candidate.phone) patch.phone = candidate.phone;
    if (!dup.document && candidate.document) patch.document = candidate.document;
    if (!dup.address && candidate.address) patch.address = candidate.address;
    if (Object.keys(patch).length > 0) await supabase.from("clients").update(patch).eq("id", dup.id);
    return { id: dup.id, reused: true };
  }

  const { data, error } = await supabase
    .from("clients")
    .insert({
      user_id: user.id,
      name: candidate.name,
      phone: candidate.phone || null,
      whatsapp: candidate.phone || null,
      document: candidate.document || null,
      address: candidate.address || null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id as string, reused: false };
}

/* --------------------- Conversão em Projeto/Obra -------------------- */

export type ConvertResult = {
  projectId: string;
  created: boolean;
};

/**
 * Converte um orçamento aprovado em Projeto/Obra sem duplicar cadastros.
 * - Se o orçamento já tem projeto vinculado, reaproveita.
 * - Se já existe projeto do mesmo cliente com o mesmo nome, reaproveita e vincula.
 * - Fotos do orçamento e o valor previsto (contas a receber) são reaproveitados.
 */
export async function convertBudgetToProject(budgetId: string): Promise<ConvertResult> {
  const user = (await supabase.auth.getUser()).data.user!;

  const { data: budget, error: bErr } = await supabase
    .from("budgets")
    .select("*, clients(id,name,address)")
    .eq("id", budgetId)
    .maybeSingle();
  if (bErr) throw bErr;
  if (!budget) throw new Error("Orçamento não encontrado.");
  if (!isApprovedBudget(budget.status)) throw new Error("Converta apenas orçamentos aprovados ou assinados.");

  let projectId: string | null = budget.project_id ?? null;
  let created = false;

  if (!projectId) {
    const desiredName = budget.title || `Obra — ${budget.clients?.name ?? "Cliente"}`;
    const { data: projects } = await supabase
      .from("projects")
      .select("id,name,client_id,status");

    const existing = (projects ?? []).find(
      (p: any) =>
        p.client_id &&
        p.client_id === budget.client_id &&
        normalizeName(p.name) === normalizeName(desiredName)
    );

    if (existing) {
      projectId = existing.id as string;
    } else {
      const { data: np, error: pErr } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          client_id: budget.client_id ?? null,
          name: desiredName,
          property_type: "residencial",
          service_type: budget.kind === "rapido" ? "manutencao" : "instalacao",
          address: budget.clients?.address ?? null,
          description: budget.observations ?? null,
          status: "em_andamento",
        })
        .select("id")
        .single();
      if (pErr || !np) throw pErr ?? new Error("Erro ao criar a obra.");
      projectId = np.id as string;
      created = true;
    }

    await supabase.from("budgets").update({ project_id: projectId }).eq("id", budgetId);
  }

  // Fotos do levantamento passam a pertencer também à obra (sem duplicar linhas).
  await supabase
    .from("project_photos")
    .update({ project_id: projectId, client_id: budget.client_id ?? null })
    .eq("budget_id", budgetId)
    .is("project_id", null);

  // Valor previsto no financeiro (uma única previsão por orçamento).
  const contracted = Number(budget.grand_total) || 0;
  if (contracted > 0) {
    const { data: receivables } = await supabase
      .from("work_receivables")
      .select("id")
      .eq("budget_id", budgetId);
    if (!receivables || receivables.length === 0) {
      const due = new Date();
      due.setDate(due.getDate() + 30);
      await supabase.from("work_receivables").insert({
        user_id: user.id,
        project_id: projectId,
        client_id: budget.client_id ?? null,
        budget_id: budgetId,
        amount: contracted,
        due_date: due.toISOString().slice(0, 10),
        status: "pendente",
        notes: "Valor previsto do orçamento aprovado",
      });
    } else {
      await supabase
        .from("work_receivables")
        .update({ project_id: projectId, client_id: budget.client_id ?? null })
        .eq("budget_id", budgetId)
        .is("project_id", null);
    }
  }

  await supabase.from("project_history").insert({
    user_id: user.id,
    project_id: projectId,
    action: created ? "obra_criada" : "orcamento_vinculado",
    details: created
      ? `Obra criada a partir do orçamento "${budget.title}".`
      : `Orçamento "${budget.title}" vinculado à obra existente.`,
  });

  return { projectId: projectId as string, created };
}

/* ------------------------ Histórico do cliente ---------------------- */

export type ClientHistory = {
  clientId: string;
  clientName: string;
  budgets: number;
  projects: number;
  contracted: number;
  received: number;
  pending: number;
  services: string[];
};

export function buildClientHistory(args: {
  clientId: string;
  clientName: string;
  budgets: any[];
  projects: any[];
  payments: any[];
  items: { budget_id: string; item_kind: string; description: string }[];
}): ClientHistory {
  const budgets = args.budgets.filter((b) => b.client_id === args.clientId);
  const projects = args.projects.filter((p) => p.client_id === args.clientId);
  const projectIds = new Set(projects.map((p) => p.id));
  const budgetIds = new Set(budgets.map((b) => b.id));

  const contracted = budgets
    .filter((b) => isApprovedBudget(b.status))
    .reduce((s, b) => s + (Number(b.grand_total) || 0), 0);

  const received = args.payments
    .filter(
      (p) =>
        p.client_id === args.clientId ||
        (p.project_id && projectIds.has(p.project_id)) ||
        (p.budget_id && budgetIds.has(p.budget_id))
    )
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);

  const services = Array.from(
    new Set(
      args.items
        .filter((i) => budgetIds.has(i.budget_id) && i.item_kind !== "material")
        .map((i) => i.description)
    )
  ).slice(0, 20);

  return {
    clientId: args.clientId,
    clientName: args.clientName,
    budgets: budgets.length,
    projects: projects.length,
    contracted,
    received,
    pending: Math.max(0, contracted - received),
    services,
  };
}

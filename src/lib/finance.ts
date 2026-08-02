/**
 * Controle financeiro de recebimentos por obra.
 * Centraliza status, agregações e alertas usados no Dashboard,
 * na lista de Projetos, na Central da Obra e nos relatórios.
 */

export type FinanceStatusKey = "nao_recebido" | "parcial" | "quitado";

export type FinanceStatus = {
  key: FinanceStatusKey;
  label: string;
  emoji: string;
  className: string;
};

export const FINANCE_STATUS: Record<FinanceStatusKey, FinanceStatus> = {
  nao_recebido: { key: "nao_recebido", label: "Não recebido", emoji: "🔴", className: "bg-destructive/15 text-destructive" },
  parcial: { key: "parcial", label: "Recebimento parcial", emoji: "🟡", className: "bg-warning/20 text-warning" },
  quitado: { key: "quitado", label: "Recebido integralmente", emoji: "🟢", className: "bg-success/15 text-success" },
};

export function financeStatus(contracted: number, received: number): FinanceStatus {
  const c = Number(contracted) || 0;
  const r = Number(received) || 0;
  if (c > 0 && r >= c - 0.009) return FINANCE_STATUS.quitado;
  if (r > 0) return FINANCE_STATUS.parcial;
  return FINANCE_STATUS.nao_recebido;
}

/* --------- Registros ativos: exclusões, cancelamentos e arquivamentos --------- */

/** Status de projeto que NÃO entram em nenhum cálculo financeiro. */
export const INACTIVE_PROJECT_STATUSES = ["cancelado", "arquivado", "excluido", "deletado"];

/** Status de orçamento que NÃO entram em nenhum cálculo financeiro. */
export const INACTIVE_BUDGET_STATUSES = ["recusado", "cancelado", "arquivado", "excluido", "deletado"];

export const isActiveProject = (status?: string | null) =>
  !INACTIVE_PROJECT_STATUSES.includes(String(status ?? "").toLowerCase());

export const isActiveBudget = (status?: string | null) =>
  !INACTIVE_BUDGET_STATUSES.includes(String(status ?? "").toLowerCase());

export type PaymentRow = {
  id?: string;
  amount: number | string;
  method?: string | null;
  paid_at: string;
  paid_time?: string | null;
  notes?: string | null;
  project_id?: string | null;
  budget_id?: string | null;
  client_id?: string | null;
  created_at?: string;
};

export const sumPayments = (payments: PaymentRow[]) =>
  payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);

export type WorkFinance = {
  contracted: number;
  received: number;
  pending: number;
  percent: number;
  status: FinanceStatus;
  lastPaymentAt: string | null;
  daysPending: number;
};

/** Dias desde o último pagamento (ou desde o início, quando nada foi recebido). */
function daysSince(iso?: string | null) {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}

export function buildWorkFinance(
  contracted: number,
  payments: PaymentRow[],
  referenceDate?: string | null,
): WorkFinance {
  const c = Number(contracted) || 0;
  const received = sumPayments(payments);
  const pending = Math.max(0, c - received);
  const sorted = [...payments].sort((a, b) => String(a.paid_at).localeCompare(String(b.paid_at)));
  const lastPaymentAt = sorted.length ? String(sorted[sorted.length - 1]!.paid_at) : null;
  return {
    contracted: c,
    received,
    pending,
    percent: c > 0 ? Math.min(100, Math.round((received / c) * 100)) : 0,
    status: financeStatus(c, received),
    lastPaymentAt,
    daysPending: pending > 0 ? daysSince(lastPaymentAt ?? referenceDate ?? null) : 0,
  };
}

/** Alertas de cobrança exibidos em cards e listas. */
export function financeAlerts(f: WorkFinance): string[] {
  const out: string[] = [];
  if (f.contracted <= 0) return out;
  if (f.pending > 0 && f.daysPending > 15) out.push(`Pagamento pendente há mais de ${f.daysPending} dias`);
  if (f.status.key === "parcial") out.push("Recebimento parcial");
  else if (f.status.key === "nao_recebido" && f.pending > 0) out.push("Saldo em aberto");
  return out;
}

export const MONTH_LABELS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Recebimentos agrupados por mês (últimos N meses, incluindo o atual). */
export function paymentsByMonth(payments: PaymentRow[], months = 6) {
  const now = new Date();
  const buckets: { key: string; name: string; amount: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      name: `${MONTH_LABELS[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`,
      amount: 0,
    });
  }
  const index = new Map(buckets.map((b) => [b.key, b]));
  for (const p of payments) {
    const key = String(p.paid_at ?? "").slice(0, 7);
    const bucket = index.get(key);
    if (bucket) bucket.amount += Number(p.amount) || 0;
  }
  return buckets;
}

/** Recebimentos agrupados por cliente (maiores primeiro). */
export function paymentsByClient(
  payments: PaymentRow[],
  clientName: (id?: string | null) => string,
  limit = 6,
) {
  const map = new Map<string, number>();
  for (const p of payments) {
    const name = clientName(p.client_id) || "Sem cliente";
    map.set(name, (map.get(name) ?? 0) + (Number(p.amount) || 0));
  }
  return [...map.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

export type FinanceTotals = {
  sold: number;
  received: number;
  pending: number;
  counts: { open: number; partial: number; settled: number };
};

export function aggregateFinance(works: WorkFinance[]): FinanceTotals {
  const totals: FinanceTotals = { sold: 0, received: 0, pending: 0, counts: { open: 0, partial: 0, settled: 0 } };
  for (const w of works) {
    totals.sold += w.contracted;
    totals.received += w.received;
    totals.pending += w.pending;
    if (w.status.key === "quitado") totals.counts.settled += 1;
    else if (w.status.key === "parcial") totals.counts.partial += 1;
    else totals.counts.open += 1;
  }
  return totals;
}

/* ==================================================================
 * Despesas, recebimentos previstos, fluxo de caixa e rentabilidade
 * ================================================================== */

export type ExpenseCategoryKey =
  | "combustivel" | "alimentacao" | "ferramentas" | "material_extra" | "frete" | "mao_de_obra" | "outros";

export const EXPENSE_CATEGORIES: { value: ExpenseCategoryKey; label: string; emoji: string }[] = [
  { value: "combustivel", label: "Combustível", emoji: "⛽" },
  { value: "alimentacao", label: "Alimentação", emoji: "🍽" },
  { value: "ferramentas", label: "Ferramentas", emoji: "🧰" },
  { value: "material_extra", label: "Material extra", emoji: "📦" },
  { value: "frete", label: "Frete", emoji: "🚚" },
  { value: "mao_de_obra", label: "Mão de obra", emoji: "👷" },
  { value: "outros", label: "Outros", emoji: "•" },
];

export const expenseCategoryLabel = (v?: string | null) =>
  EXPENSE_CATEGORIES.find((c) => c.value === v)?.label ?? "Outros";
export const expenseCategoryEmoji = (v?: string | null) =>
  EXPENSE_CATEGORIES.find((c) => c.value === v)?.emoji ?? "•";

export type ExpenseRow = {
  id?: string;
  description: string;
  category?: string | null;
  amount: number | string;
  spent_at: string;
  notes?: string | null;
  project_id?: string | null;
  client_id?: string | null;
};

export type ReceivableRow = {
  id?: string;
  amount: number | string;
  due_date: string;
  status?: string | null;
  notes?: string | null;
  project_id?: string | null;
  client_id?: string | null;
};

export const sumExpenses = (rows: ExpenseRow[]) => rows.reduce((s, e) => s + (Number(e.amount) || 0), 0);

/** Recebimentos previstos ainda em aberto. */
export const openReceivables = (rows: ReceivableRow[]) =>
  rows.filter((r) => (r.status ?? "previsto") === "previsto");

export const sumReceivables = (rows: ReceivableRow[]) =>
  openReceivables(rows).reduce((s, r) => s + (Number(r.amount) || 0), 0);

const todayISO = () => new Date().toISOString().slice(0, 10);

/** Previsões vencidas (data prevista já passou e ainda não foram recebidas). */
export const overdueReceivables = (rows: ReceivableRow[]) =>
  openReceivables(rows).filter((r) => String(r.due_date) < todayISO());

/** Previsões dos próximos N dias. */
export function upcomingReceivables(rows: ReceivableRow[], days = 30) {
  const limit = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const today = todayISO();
  return openReceivables(rows)
    .filter((r) => String(r.due_date) >= today && String(r.due_date) <= limit)
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
}

export type CashFlow = {
  inflow: number;
  outflow: number;
  balance: number;
  byCategory: { name: string; amount: number }[];
};

/** Fluxo de caixa real: entradas (pagamentos) menos saídas (despesas). */
export function buildCashFlow(payments: PaymentRow[], expenses: ExpenseRow[]): CashFlow {
  const inflow = sumPayments(payments);
  const outflow = sumExpenses(expenses);
  const map = new Map<string, number>();
  for (const e of expenses) {
    const label = expenseCategoryLabel(e.category);
    map.set(label, (map.get(label) ?? 0) + (Number(e.amount) || 0));
  }
  return {
    inflow,
    outflow,
    balance: inflow - outflow,
    byCategory: [...map.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  };
}

export type Profitability = {
  sold: number;
  costs: number;
  profit: number;
  margin: number;
};

/**
 * Rentabilidade da obra: valor vendido menos custos (materiais do orçamento)
 * e despesas lançadas.
 */
export function buildProfitability(sold: number, materialCost: number, expenses: number): Profitability {
  const s = Number(sold) || 0;
  const costs = (Number(materialCost) || 0) + (Number(expenses) || 0);
  const profit = s - costs;
  return { sold: s, costs, profit, margin: s > 0 ? Math.round((profit / s) * 100) : 0 };
}

/* ------------------------------ Linha do tempo ------------------------------ */

export type FinanceTimelineItem = {
  id: string;
  date: string;
  title: string;
  detail?: string;
  emoji: string;
  amount?: number;
};

/** Histórico financeiro cronológico da obra. */
export function buildFinanceTimeline(input: {
  contracted: number;
  budget?: { id?: string; created_at?: string | null; approved_at?: string | null; signed_at?: string | null; grand_total?: number | null } | null;
  payments: PaymentRow[];
  expenses?: ExpenseRow[];
  audit?: { id: string; created_at: string; action: string; field?: string | null; old_value?: string | null; new_value?: string | null; entity: string }[];
}): FinanceTimelineItem[] {
  const items: FinanceTimelineItem[] = [];
  const b = input.budget;
  if (b?.created_at) {
    items.push({ id: `b-created-${b.id}`, date: b.created_at, emoji: "🧾", title: "Orçamento criado", amount: Number(b.grand_total ?? 0) });
  }
  if (b?.approved_at) items.push({ id: `b-approved-${b.id}`, date: b.approved_at, emoji: "✅", title: "Orçamento aprovado pelo cliente" });
  if (b?.signed_at) items.push({ id: `b-signed-${b.id}`, date: b.signed_at, emoji: "✍️", title: "Orçamento assinado digitalmente" });

  const sorted = [...input.payments].sort((a, b2) => String(a.paid_at).localeCompare(String(b2.paid_at)));
  let acc = 0;
  sorted.forEach((p, i) => {
    acc += Number(p.amount) || 0;
    const remaining = Math.max(0, (Number(input.contracted) || 0) - acc);
    const isFirst = i === 0;
    const isFinal = remaining <= 0.009 && input.contracted > 0;
    items.push({
      id: `p-${p.id ?? i}`,
      date: p.paid_at + (p.paid_time ? `T${String(p.paid_time).slice(0, 5)}` : ""),
      emoji: isFinal ? "🟢" : isFirst ? "💵" : "💰",
      title: isFinal ? "Pagamento final recebido" : isFirst ? "Primeiro pagamento recebido" : "Pagamento parcial recebido",
      detail: input.contracted > 0 ? `Saldo restante: ${remaining.toFixed(2)}` : undefined,
      amount: Number(p.amount) || 0,
    });
  });

  for (const e of input.expenses ?? []) {
    items.push({
      id: `e-${e.id}`,
      date: e.spent_at,
      emoji: "🧾",
      title: `Despesa: ${e.description}`,
      detail: expenseCategoryLabel(e.category),
      amount: -(Number(e.amount) || 0),
    });
  }

  for (const a of input.audit ?? []) {
    if (a.action !== "update") continue;
    items.push({
      id: `a-${a.id}`,
      date: a.created_at,
      emoji: "✏️",
      title: "Alteração financeira",
      detail: `${a.field ?? "valor"}: ${a.old_value ?? "—"} → ${a.new_value ?? "—"}`,
    });
  }

  return items.sort((a, b2) => String(b2.date).localeCompare(String(a.date)));
}

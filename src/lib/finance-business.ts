import {
  MONTH_LABELS,
  expenseCategoryLabel,
  sumExpenses,
  sumPayments,
  type ExpenseRow,
  type PaymentRow,
  type ReceivableRow,
} from "@/lib/finance";
import type { ProjectFinance } from "@/hooks/useFinanceOverview";

export type PeriodKey = "hoje" | "semana" | "mes" | "ano" | "tudo" | "custom";

export const PERIODS: { value: PeriodKey; label: string }[] = [
  { value: "hoje", label: "Hoje" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mês" },
  { value: "ano", label: "Ano" },
  { value: "tudo", label: "Tudo" },
  { value: "custom", label: "Personalizado" },
];

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Intervalo de datas (YYYY-MM-DD) de um período selecionado. */
export function periodRange(period: PeriodKey, from?: string, to?: string): { from: string; to: string; label: string } {
  const now = new Date();
  const end = iso(now);
  if (period === "custom") {
    return { from: from || "0000-01-01", to: to || end, label: "Período personalizado" };
  }
  if (period === "hoje") return { from: end, to: end, label: "Hoje" };
  if (period === "semana") {
    const d = new Date(now);
    d.setDate(d.getDate() - d.getDay());
    return { from: iso(d), to: end, label: "Esta semana" };
  }
  if (period === "mes") {
    return { from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`, to: end, label: "Este mês" };
  }
  if (period === "ano") return { from: `${now.getFullYear()}-01-01`, to: end, label: "Este ano" };
  return { from: "0000-01-01", to: "9999-12-31", label: "Todo o período" };
}

export const inRange = (date: string | null | undefined, r: { from: string; to: string }) =>
  !!date && String(date).slice(0, 10) >= r.from && String(date).slice(0, 10) <= r.to;

/* --------------------------------- Indicadores --------------------------------- */

export type BusinessKpis = {
  revenue: number;
  received: number;
  pending: number;
  expenses: number;
  profit: number;
  margin: number;
  worksCount: number;
  clientsCount: number;
  budgetsCount: number;
  averageTicket: number;
  averageProfit: number;
  topClient: { name: string; amount: number } | null;
  topService: { name: string; profit: number } | null;
};

const serviceLabel = (v?: string | null) =>
  ({ instalacao: "Instalação", manutencao: "Manutenção", reforma: "Reforma", projeto: "Projeto" })[v ?? ""] ??
  (v ? v.charAt(0).toUpperCase() + v.slice(1) : "Outros");

/** Indicadores gerais do negócio a partir das obras, pagamentos e despesas. */
export function buildBusinessKpis(
  works: ProjectFinance[],
  payments: PaymentRow[],
  expenses: ExpenseRow[],
  clientsCount: number,
  budgetsCount = 0,
): BusinessKpis {
  const active = works.filter((w) => w.contracted > 0 || w.received > 0);
  const revenue = active.reduce((s, w) => s + w.contracted, 0);
  const received = sumPayments(payments);
  const pending = active.reduce((s, w) => s + w.pending, 0);
  const expensesTotal = sumExpenses(expenses);
  const materials = active.reduce((s, w) => s + w.materialsCost, 0);
  const profit = revenue - materials - expensesTotal;

  const byClient = new Map<string, number>();
  for (const w of active) byClient.set(w.clientName, (byClient.get(w.clientName) ?? 0) + w.contracted);
  const topClientEntry = [...byClient.entries()].sort((a, b) => b[1] - a[1])[0];

  const byService = new Map<string, number>();
  for (const w of active) {
    const label = serviceLabel(w.serviceType);
    byService.set(label, (byService.get(label) ?? 0) + w.profit);
  }
  const topServiceEntry = [...byService.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    revenue,
    received,
    pending,
    expenses: expensesTotal,
    profit,
    margin: revenue > 0 ? Math.round((profit / revenue) * 100) : 0,
    worksCount: active.length,
    clientsCount,
    budgetsCount,
    averageTicket: active.length ? revenue / active.length : 0,
    averageProfit: active.length ? profit / active.length : 0,
    topClient: topClientEntry ? { name: topClientEntry[0], amount: topClientEntry[1] } : null,
    topService: topServiceEntry ? { name: topServiceEntry[0], profit: topServiceEntry[1] } : null,
  };
}

export type MonthlySeries = {
  key: string;
  name: string;
  received: number;
  expenses: number;
  profit: number;
  works: number;
};

/** Série mensal com recebimentos, despesas, lucro e obras iniciadas. */
export function buildMonthlySeries(
  payments: PaymentRow[],
  expenses: ExpenseRow[],
  works: ProjectFinance[],
  months = 6,
): MonthlySeries[] {
  const now = new Date();
  const buckets: MonthlySeries[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      name: `${MONTH_LABELS[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`,
      received: 0,
      expenses: 0,
      profit: 0,
      works: 0,
    });
  }
  const index = new Map(buckets.map((b) => [b.key, b]));
  const bucketOf = (date?: string | null) => (date ? index.get(String(date).slice(0, 7)) : undefined);

  for (const p of payments) {
    const b = bucketOf(p.paid_at);
    if (b) b.received += Number(p.amount) || 0;
  }
  for (const e of expenses) {
    const b = bucketOf(e.spent_at);
    if (b) b.expenses += Number(e.amount) || 0;
  }
  for (const w of works) {
    const b = bucketOf(w.createdAt);
    if (b) b.works += 1;
  }
  for (const b of buckets) b.profit = b.received - b.expenses;
  return buckets;
}

/** Comparativo entre o mês atual e o anterior. */
export function monthComparison(series: MonthlySeries[]) {
  const current = series[series.length - 1];
  const previous = series[series.length - 2];
  if (!current || !previous) return null;
  const diff = current.received - previous.received;
  const percent = previous.received > 0 ? Math.round((diff / previous.received) * 100) : current.received > 0 ? 100 : 0;
  return { current, previous, diff, percent };
}

/* ----------------------------- Contas a receber ----------------------------- */

export type ReceivableFilter = "todos" | "aberto" | "parcial" | "quitado" | "atrasado";

export const RECEIVABLE_FILTERS: { value: ReceivableFilter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "aberto", label: "Em aberto" },
  { value: "parcial", label: "Parcial" },
  { value: "quitado", label: "Quitado" },
  { value: "atrasado", label: "Atrasado" },
];

export const isLateWork = (w: ProjectFinance) => w.pending > 0 && w.daysPending > 15;

export function filterWorks(works: ProjectFinance[], filter: ReceivableFilter) {
  const active = works.filter((w) => w.contracted > 0 || w.received > 0);
  if (filter === "aberto") return active.filter((w) => w.status.key === "nao_recebido");
  if (filter === "parcial") return active.filter((w) => w.status.key === "parcial");
  if (filter === "quitado") return active.filter((w) => w.status.key === "quitado");
  if (filter === "atrasado") return active.filter(isLateWork);
  return active;
}

/* --------------------------------- Alertas --------------------------------- */

export type BusinessAlert = { id: string; emoji: string; title: string; detail: string; projectId?: string };

/** Avisos financeiros consolidados do negócio. */
export function buildBusinessAlerts(
  works: ProjectFinance[],
  receivables: ReceivableRow[],
  formatMoney: (n: number) => string,
  formatDate: (v: string) => string,
): BusinessAlert[] {
  const out: BusinessAlert[] = [];
  const today = iso(new Date());

  for (const w of works.filter(isLateWork).sort((a, b) => b.daysPending - a.daysPending).slice(0, 8)) {
    out.push({
      id: `late-${w.projectId}`,
      emoji: "⏰",
      title: `${w.clientName} — pagamento atrasado`,
      detail: `${formatMoney(w.pending)} pendente há ${w.daysPending} dias · ${w.projectName}`,
      projectId: w.projectId,
    });
  }

  for (const w of works.filter((w) => w.contracted > 0 && w.received === 0).slice(0, 8)) {
    out.push({
      id: `noentry-${w.projectId}`,
      emoji: "🚧",
      title: `${w.clientName} — orçamento aprovado sem entrada`,
      detail: `${formatMoney(w.contracted)} contratado, nada recebido · ${w.projectName}`,
      projectId: w.projectId,
    });
  }

  for (const r of receivables.filter((r) => (r.status ?? "previsto") === "previsto")) {
    const late = String(r.due_date) < today;
    out.push({
      id: `rec-${r.id}`,
      emoji: late ? "⚠️" : "📅",
      title: late ? "Recebimento previsto vencido" : "Recebimento previsto",
      detail: `${formatMoney(Number(r.amount) || 0)} em ${formatDate(r.due_date)}${r.notes ? ` · ${r.notes}` : ""}`,
    });
  }

  return out;
}

/** Despesas agrupadas por categoria, com percentual do total. */
export function expensesByCategory(expenses: ExpenseRow[]) {
  const map = new Map<string, number>();
  for (const e of expenses) {
    const label = expenseCategoryLabel(e.category);
    map.set(label, (map.get(label) ?? 0) + (Number(e.amount) || 0));
  }
  const total = sumExpenses(expenses);
  return [...map.entries()]
    .map(([name, amount]) => ({ name, amount, percent: total > 0 ? Math.round((amount / total) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

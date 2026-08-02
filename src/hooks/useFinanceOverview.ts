import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  aggregateFinance,
  buildWorkFinance,
  paymentsByClient,
  paymentsByMonth,
  buildCashFlow,
  buildProfitability,
  sumExpenses,
  isActiveProject,
  isActiveBudget,
  upcomingReceivables,
  overdueReceivables,
  type ExpenseRow,
  type ReceivableRow,
  type PaymentRow,
  type WorkFinance,
} from "@/lib/finance";

const APPROVED = ["aprovado", "assinado", "finalizado", "concluido"];

export type ProjectFinance = WorkFinance & {
  projectId: string;
  projectName: string;
  clientName: string;
  clientId: string | null;
  budgetId: string | null;
  status: WorkFinance["status"];
  serviceType: string | null;
  projectStatus: string | null;
  createdAt: string | null;
  materialsCost: number;
  expensesCost: number;
  profit: number;
};

/**
 * Visão financeira consolidada (contratado x recebido x pendente) de todas as obras.
 * Usada no Dashboard, na lista de Projetos e nos relatórios.
 */
export function useFinanceOverview() {
  const query = useQuery({
    queryKey: ["finance-overview"],
    queryFn: async () => {
      const [projects, budgets, payments, clients, expenses, receivables] = await Promise.all([
        supabase.from("projects").select("id,name,client_id,status,service_type,created_at"),
        supabase.from("budgets").select("id,project_id,client_id,status,grand_total,materials_total,created_at"),
        supabase.from("work_payments").select("*").order("paid_at", { ascending: false }),
        supabase.from("clients").select("id,name"),
        supabase.from("work_expenses").select("*").order("spent_at", { ascending: false }),
        supabase.from("work_receivables").select("*").order("due_date"),
      ]);

      // Somente registros ativos entram no financeiro: projetos e orçamentos
      // cancelados, arquivados ou excluídos são ignorados em todos os cálculos.
      const activeProjects = (projects.data ?? []).filter((p: any) => isActiveProject(p.status));
      const activeProjectIds = new Set(activeProjects.map((p: any) => p.id as string));
      const activeBudgets = (budgets.data ?? []).filter(
        (b: any) => isActiveBudget(b.status) && (!b.project_id || activeProjectIds.has(b.project_id)),
      );
      const activeBudgetIds = new Set(activeBudgets.map((b: any) => b.id as string));

      /** Um lançamento só conta quando pertence a um projeto/orçamento ativo. */
      const belongsToActive = (row: { project_id?: string | null; budget_id?: string | null }) => {
        if (row.project_id) return activeProjectIds.has(row.project_id);
        if (row.budget_id) return activeBudgetIds.has(row.budget_id);
        return true;
      };

      const expenseRows = ((expenses.data ?? []) as unknown as ExpenseRow[]).filter(belongsToActive);
      const receivableRows = ((receivables.data ?? []) as unknown as ReceivableRow[]).filter(belongsToActive);

      const clientName = new Map((clients.data ?? []).map((c: any) => [c.id as string, c.name as string]));
      const paymentRows = ((payments.data ?? []) as PaymentRow[]).filter(belongsToActive);

      const paymentsByProject = new Map<string, PaymentRow[]>();
      for (const p of paymentRows) {
        const key = p.project_id ?? `budget:${p.budget_id ?? "none"}`;
        const list = paymentsByProject.get(key) ?? [];
        list.push(p);
        paymentsByProject.set(key, list);
      }

      const budgetsByProject = new Map<string, any[]>();
      for (const b of activeBudgets) {
        if (!b.project_id) continue;
        const list = budgetsByProject.get(b.project_id) ?? [];
        list.push(b);
        budgetsByProject.set(b.project_id, list);
      }

      const works: ProjectFinance[] = activeProjects.map((p: any) => {
        const list = budgetsByProject.get(p.id) ?? [];
        const approved = list.filter((b) => APPROVED.includes(b.status));
        const pool = approved.length ? approved : list;
        const best = pool.reduce(
          (acc: any, b: any) => (Number(b.grand_total || 0) > Number(acc?.grand_total || 0) ? b : acc),
          null as any,
        );
        const contracted = Number(best?.grand_total ?? 0);
        const finance = buildWorkFinance(contracted, paymentsByProject.get(p.id) ?? [], p.created_at);
        const materialsCost = Number(best?.materials_total ?? 0);
        const expensesCost = sumExpenses(expenseRows.filter((e) => e.project_id === p.id));
        return {
          ...finance,
          serviceType: p.service_type ?? null,
          projectStatus: p.status ?? null,
          createdAt: p.created_at ?? null,
          materialsCost,
          expensesCost,
          profit: contracted - materialsCost - expensesCost,
          projectId: p.id,
          projectName: p.name,
          clientId: p.client_id ?? null,
          clientName: clientName.get(p.client_id) ?? "Sem cliente",
          budgetId: best?.id ?? null,
        };
      });

      const withValue = works.filter((w) => w.contracted > 0 || w.received > 0);
      const materialsTotal = activeBudgets.reduce(
        (sum: number, b: any) => sum + Number(b.materials_total ?? 0),
        0,
      );
      const cashFlow = buildCashFlow(paymentRows, expenseRows);
      const profitability = buildProfitability(
        withValue.reduce((s, w) => s + w.contracted, 0),
        materialsTotal,
        sumExpenses(expenseRows),
      );

      return {
        works,
        byProject: new Map(works.map((w) => [w.projectId, w])),
        totals: aggregateFinance(withValue),
        monthly: paymentsByMonth(paymentRows, 6),
        byClient: paymentsByClient(paymentRows, (id) => clientName.get(id ?? "") ?? "Sem cliente"),
        payments: paymentRows,
        clientsCount: new Set(works.map((w) => w.clientId).filter(Boolean)).size,
        budgetsCount: activeBudgets.length,
        clientNames: clientName,
        expenses: expenseRows,
        receivables: receivableRows,
        upcoming: upcomingReceivables(receivableRows, 30),
        overdue: overdueReceivables(receivableRows),
        cashFlow,
        profitability,
        alerts: withValue
          .filter((w) => w.pending > 0)
          .sort((a, b) => b.daysPending - a.daysPending)
          .slice(0, 5),
      };
    },
  });

  return query;
}

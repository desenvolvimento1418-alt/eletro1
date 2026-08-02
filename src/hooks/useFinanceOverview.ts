import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  aggregateFinance,
  buildWorkFinance,
  paymentsByClient,
  paymentsByMonth,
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
};

/**
 * Visão financeira consolidada (contratado x recebido x pendente) de todas as obras.
 * Usada no Dashboard, na lista de Projetos e nos relatórios.
 */
export function useFinanceOverview() {
  const query = useQuery({
    queryKey: ["finance-overview"],
    queryFn: async () => {
      const [projects, budgets, payments, clients] = await Promise.all([
        supabase.from("projects").select("id,name,client_id,status,service_type,created_at"),
        supabase.from("budgets").select("id,project_id,client_id,status,grand_total,created_at"),
        supabase.from("work_payments").select("*").order("paid_at", { ascending: false }),
        supabase.from("clients").select("id,name"),
      ]);

      const clientName = new Map((clients.data ?? []).map((c: any) => [c.id as string, c.name as string]));
      const paymentRows = (payments.data ?? []) as PaymentRow[];

      const paymentsByProject = new Map<string, PaymentRow[]>();
      for (const p of paymentRows) {
        const key = p.project_id ?? `budget:${p.budget_id ?? "none"}`;
        const list = paymentsByProject.get(key) ?? [];
        list.push(p);
        paymentsByProject.set(key, list);
      }

      const budgetsByProject = new Map<string, any[]>();
      for (const b of budgets.data ?? []) {
        if (!b.project_id) continue;
        const list = budgetsByProject.get(b.project_id) ?? [];
        list.push(b);
        budgetsByProject.set(b.project_id, list);
      }

      const works: ProjectFinance[] = (projects.data ?? []).map((p: any) => {
        const list = budgetsByProject.get(p.id) ?? [];
        const approved = list.filter((b) => APPROVED.includes(b.status));
        const pool = approved.length ? approved : list;
        const best = pool.reduce(
          (acc: any, b: any) => (Number(b.grand_total || 0) > Number(acc?.grand_total || 0) ? b : acc),
          null as any,
        );
        const contracted = Number(best?.grand_total ?? 0);
        const finance = buildWorkFinance(contracted, paymentsByProject.get(p.id) ?? [], p.created_at);
        return {
          ...finance,
          projectId: p.id,
          projectName: p.name,
          clientId: p.client_id ?? null,
          clientName: clientName.get(p.client_id) ?? "Sem cliente",
          budgetId: best?.id ?? null,
        };
      });

      const withValue = works.filter((w) => w.contracted > 0 || w.received > 0);

      return {
        works,
        byProject: new Map(works.map((w) => [w.projectId, w])),
        totals: aggregateFinance(withValue),
        monthly: paymentsByMonth(paymentRows, 6),
        byClient: paymentsByClient(paymentRows, (id) => clientName.get(id ?? "") ?? "Sem cliente"),
        payments: paymentRows,
        alerts: withValue
          .filter((w) => w.pending > 0)
          .sort((a, b) => b.daysPending - a.daysPending)
          .slice(0, 5),
      };
    },
  });

  return query;
}

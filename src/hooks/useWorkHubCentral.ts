import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { convertBudgetToProject, buildClientHistory, isApprovedBudget } from "@/lib/work-hub-central";
import { isActiveBudget, isActiveProject } from "@/lib/finance";

const supabase = supabaseClient as any;

/** Dados consolidados da Central da Obra (orçamentos + projetos + financeiro). */
export function useWorkHubCentral() {
  const qc = useQueryClient();

  const data = useQuery({
    queryKey: ["work-hub-central"],
    queryFn: async () => {
      const [budgets, projects, clients, payments, items] = await Promise.all([
        supabase.from("budgets").select("*, clients(id,name,phone,whatsapp)").order("created_at", { ascending: false }),
        supabase.from("projects").select("*, clients(id,name,phone,whatsapp)").order("created_at", { ascending: false }),
        supabase.from("clients").select("id,name,phone,whatsapp,document,address").order("name"),
        supabase.from("work_payments").select("*").order("paid_at", { ascending: false }),
        supabase.from("budget_items").select("budget_id,item_kind,description"),
      ]);
      return {
        budgets: (budgets.data ?? []) as any[],
        projects: (projects.data ?? []) as any[],
        clients: (clients.data ?? []) as any[],
        payments: (payments.data ?? []) as any[],
        items: (items.data ?? []) as any[],
      };
    },
  });

  const d = data.data;

  const summary = useMemo(() => {
    const budgets = (d?.budgets ?? []).filter((b) => isActiveBudget(b.status));
    const projects = (d?.projects ?? []).filter((p) => isActiveProject(p.status));
    const approved = budgets.filter((b) => isApprovedBudget(b.status));
    const contracted = approved.reduce((s, b) => s + (Number(b.grand_total) || 0), 0);
    const received = (d?.payments ?? []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return {
      budgetsCount: budgets.length,
      waiting: budgets.filter((b) => ["enviado", "visualizado", "em_negociacao"].includes(b.status)).length,
      approvedCount: approved.length,
      projectsCount: projects.length,
      contracted,
      received,
      pending: Math.max(0, contracted - received),
    };
  }, [d]);

  const clientHistory = (clientId: string, clientName: string) =>
    buildClientHistory({
      clientId,
      clientName,
      budgets: d?.budgets ?? [],
      projects: d?.projects ?? [],
      payments: d?.payments ?? [],
      items: d?.items ?? [],
    });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["work-hub-central"] });
    qc.invalidateQueries({ queryKey: ["budgets"] });
    qc.invalidateQueries({ queryKey: ["projects"] });
    qc.invalidateQueries({ queryKey: ["finance-overview"] });
  };

  const convert = useMutation({
    mutationFn: (budgetId: string) => convertBudgetToProject(budgetId),
    onSuccess: (res) => {
      invalidate();
      toast.success(res.created ? "Obra criada a partir do orçamento!" : "Orçamento vinculado à obra existente.");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return {
    isLoading: data.isLoading,
    budgets: d?.budgets ?? [],
    projects: d?.projects ?? [],
    clients: d?.clients ?? [],
    payments: d?.payments ?? [],
    summary,
    clientHistory,
    convert,
    invalidate,
    refetch: data.refetch,
  };
}

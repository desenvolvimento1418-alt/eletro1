import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { logFinanceChange } from "@/lib/finance-audit";

type Scope = {
  projectId?: string | null;
  clientId?: string | null;
  budgetId?: string | null;
  workId?: string | null;
  orderId?: string | null;
};

export type ExpenseInput = {
  id?: string;
  description: string;
  category: string;
  amount: number;
  spent_at: string;
  notes?: string | null;
};

export type ReceivableInput = {
  id?: string;
  amount: number;
  due_date: string;
  notes?: string | null;
  status?: string;
};

/**
 * Despesas, recebimentos previstos e auditoria financeira de uma obra.
 * Complementa o controle de pagamentos já existente na Central da Obra.
 */
export function useWorkFinanceExtras(scope: Scope) {
  const qc = useQueryClient();
  const projectId = scope.projectId ?? null;
  const key = projectId ?? scope.budgetId ?? scope.workId ?? "none";

  const expenses = useQuery({
    queryKey: ["work-expenses", key],
    enabled: key !== "none",
    queryFn: async () => {
      let q = supabase.from("work_expenses").select("*").order("spent_at", { ascending: false });
      q = projectId ? q.eq("project_id", projectId) : q.eq("budget_id", scope.budgetId!);
      return ((await q).data ?? []) as any[];
    },
  });

  const receivables = useQuery({
    queryKey: ["work-receivables", key],
    enabled: key !== "none",
    queryFn: async () => {
      let q = supabase.from("work_receivables").select("*").order("due_date");
      q = projectId ? q.eq("project_id", projectId) : q.eq("budget_id", scope.budgetId!);
      return ((await q).data ?? []) as any[];
    },
  });

  const audit = useQuery({
    queryKey: ["finance-audit", key],
    enabled: !!projectId,
    queryFn: async () =>
      ((
        await supabase
          .from("finance_audit_log")
          .select("*")
          .eq("project_id", projectId!)
          .order("created_at", { ascending: false })
          .limit(100)
      ).data ?? []) as any[],
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["work-expenses"] });
    qc.invalidateQueries({ queryKey: ["work-receivables"] });
    qc.invalidateQueries({ queryKey: ["finance-audit"] });
    qc.invalidateQueries({ queryKey: ["finance-overview"] });
    qc.invalidateQueries({ queryKey: ["hub-payments"] });
  };

  const saveExpense = useMutation({
    mutationFn: async (v: ExpenseInput) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada.");
      const payload = {
        description: v.description.trim(),
        category: v.category,
        amount: Number(v.amount) || 0,
        spent_at: v.spent_at,
        notes: v.notes?.trim() || null,
      };
      if (v.id) {
        const previous = (expenses.data ?? []).find((e) => e.id === v.id);
        const { error } = await supabase.from("work_expenses").update(payload).eq("id", v.id);
        if (error) throw error;
        await logFinanceChange({
          projectId,
          entity: "expense",
          entityId: v.id,
          action: "update",
          field: "valor",
          oldValue: previous?.amount ?? null,
          newValue: payload.amount,
          metadata: { description: payload.description },
        });
        return;
      }
      const { data, error } = await supabase
        .from("work_expenses")
        .insert({
          ...payload,
          user_id: uid,
          project_id: projectId,
          client_id: scope.clientId ?? null,
          budget_id: scope.budgetId ?? null,
          work_id: scope.workId ?? null,
          service_order_id: scope.orderId ?? null,
        })
        .select("id")
        .maybeSingle();
      if (error) throw error;
      await logFinanceChange({
        projectId,
        entity: "expense",
        entityId: data?.id ?? null,
        action: "create",
        field: "valor",
        newValue: payload.amount,
        metadata: { description: payload.description },
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Despesa salva");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: string) => {
      const previous = (expenses.data ?? []).find((e) => e.id === id);
      const { error } = await supabase.from("work_expenses").delete().eq("id", id);
      if (error) throw error;
      await logFinanceChange({
        projectId,
        entity: "expense",
        entityId: id,
        action: "delete",
        field: "valor",
        oldValue: previous?.amount ?? null,
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Despesa excluída");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const saveReceivable = useMutation({
    mutationFn: async (v: ReceivableInput) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada.");
      const payload = {
        amount: Number(v.amount) || 0,
        due_date: v.due_date,
        notes: v.notes?.trim() || null,
        status: v.status ?? "previsto",
      };
      if (v.id) {
        const previous = (receivables.data ?? []).find((r) => r.id === v.id);
        const { error } = await supabase.from("work_receivables").update(payload).eq("id", v.id);
        if (error) throw error;
        await logFinanceChange({
          projectId,
          entity: "receivable",
          entityId: v.id,
          action: "update",
          field: "valor previsto",
          oldValue: previous?.amount ?? null,
          newValue: payload.amount,
        });
        return;
      }
      const { data, error } = await supabase
        .from("work_receivables")
        .insert({
          ...payload,
          user_id: uid,
          project_id: projectId,
          client_id: scope.clientId ?? null,
          budget_id: scope.budgetId ?? null,
        })
        .select("id")
        .maybeSingle();
      if (error) throw error;
      await logFinanceChange({
        projectId,
        entity: "receivable",
        entityId: data?.id ?? null,
        action: "create",
        field: "valor previsto",
        newValue: payload.amount,
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Previsão de recebimento salva");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deleteReceivable = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("work_receivables").delete().eq("id", id);
      if (error) throw error;
      await logFinanceChange({ projectId, entity: "receivable", entityId: id, action: "delete" });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Previsão removida");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  /** Marca a previsão como recebida e lança o pagamento correspondente. */
  const confirmReceivable = useMutation({
    mutationFn: async (row: any) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada.");
      const { data: pay, error } = await supabase
        .from("work_payments")
        .insert({
          user_id: uid,
          project_id: projectId,
          client_id: scope.clientId ?? null,
          budget_id: scope.budgetId ?? null,
          work_id: scope.workId ?? null,
          service_order_id: scope.orderId ?? null,
          amount: Number(row.amount) || 0,
          method: "pix",
          paid_at: new Date().toISOString().slice(0, 10),
          paid_time: new Date().toTimeString().slice(0, 5),
          notes: row.notes ?? "Recebimento previsto confirmado",
        })
        .select("id")
        .maybeSingle();
      if (error) throw error;
      await supabase
        .from("work_receivables")
        .update({ status: "recebido", payment_id: pay?.id ?? null })
        .eq("id", row.id);
      await logFinanceChange({
        projectId,
        entity: "receivable",
        entityId: row.id,
        action: "update",
        field: "situação",
        oldValue: "previsto",
        newValue: "recebido",
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Recebimento confirmado");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return {
    expenses: (expenses.data ?? []) as any[],
    receivables: (receivables.data ?? []) as any[],
    audit: (audit.data ?? []) as any[],
    isLoading: expenses.isLoading || receivables.isLoading,
    saveExpense,
    deleteExpense,
    saveReceivable,
    deleteReceivable,
    confirmReceivable,
  };
}

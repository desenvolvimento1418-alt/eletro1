import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { logFinanceChange } from "@/lib/finance-audit";
import { findDuplicateGroups, type MovementRow } from "@/lib/finance-duplicates";

export type AuditPayment = MovementRow & {
  paid_at: string;
  paid_time?: string | null;
  method?: string | null;
};

export type AuditExpense = MovementRow & { spent_at: string; category: string; description: string };

/**
 * Dados da Auditoria Financeira: recebimentos, despesas, histórico de
 * alterações e análise automática de duplicidades.
 */
export function useFinanceAudit() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["finance-audit"],
    queryFn: async () => {
      const [payments, expenses, log, clients, projects] = await Promise.all([
        supabase.from("work_payments").select("*").order("paid_at", { ascending: false }),
        supabase.from("work_expenses").select("*").order("spent_at", { ascending: false }),
        supabase.from("finance_audit_log").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("clients").select("id,name"),
        supabase.from("projects").select("id,name,client_id,status"),
      ]);
      return {
        payments: (payments.data ?? []) as unknown as AuditPayment[],
        expenses: (expenses.data ?? []) as unknown as AuditExpense[],
        log: (log.data ?? []) as any[],
        clients: (clients.data ?? []) as any[],
        projects: (projects.data ?? []) as any[],
      };
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["finance-audit"] });
    qc.invalidateQueries({ queryKey: ["finance-overview"] });
    qc.invalidateQueries({ queryKey: ["work-hub"] });
    qc.invalidateQueries({ queryKey: ["work-finance-extras"] });
  };

  const duplicates = useMemo(() => {
    const data = query.data;
    if (!data) return { payments: [], expenses: [] };
    return {
      payments: findDuplicateGroups(data.payments, "payment"),
      expenses: findDuplicateGroups(data.expenses, "expense"),
    };
  }, [query.data]);

  /** Atualiza um recebimento existente — nunca cria um novo lançamento. */
  const updatePayment = useMutation({
    mutationFn: async (values: {
      id: string;
      amount: number;
      method: string;
      paid_at: string;
      paid_time?: string | null;
      notes?: string | null;
      previous: AuditPayment;
    }) => {
      const { id, previous, ...patch } = values;
      const { error } = await supabase
        .from("work_payments")
        .update({
          amount: Number(patch.amount) || 0,
          method: patch.method,
          paid_at: patch.paid_at,
          paid_time: patch.paid_time || null,
          notes: patch.notes ?? null,
        })
        .eq("id", id);
      if (error) throw error;

      const fields: Array<[string, unknown, unknown]> = [
        ["valor", Number(previous.amount) || 0, Number(patch.amount) || 0],
        ["data", previous.paid_at, patch.paid_at],
        ["forma de pagamento", previous.method ?? "", patch.method],
        ["observação", previous.notes ?? "", patch.notes ?? ""],
      ];
      for (const [field, oldValue, newValue] of fields) {
        if (String(oldValue ?? "") === String(newValue ?? "")) continue;
        await logFinanceChange({
          projectId: previous.project_id ?? null,
          entity: "payment",
          entityId: id,
          action: "update",
          field,
          oldValue: oldValue as string,
          newValue: newValue as string,
          metadata: { origem: "auditoria financeira" },
        });
      }
    },
    onSuccess: () => {
      invalidate();
      toast.success("Recebimento atualizado");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  /** Exclui um lançamento incorreto registrando o motivo informado. */
  const removeMovement = useMutation({
    mutationFn: async (input: { kind: "payment" | "expense"; row: MovementRow; reason: string }) => {
      const table = input.kind === "payment" ? "work_payments" : "work_expenses";
      const { error } = await supabase.from(table).delete().eq("id", input.row.id);
      if (error) throw error;
      await logFinanceChange({
        projectId: input.row.project_id ?? null,
        entity: input.kind,
        entityId: input.row.id,
        action: "delete",
        field: "valor",
        oldValue: Number(input.row.amount) || 0,
        newValue: null,
        metadata: { motivo: input.reason, origem: "auditoria financeira" },
      });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Lançamento excluído e registrado no histórico");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    duplicates,
    updatePayment,
    removeMovement,
    refetch: query.refetch,
  };
}

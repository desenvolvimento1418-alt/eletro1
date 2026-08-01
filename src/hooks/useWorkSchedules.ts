import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { WorkPriority, WorkStatus } from "@/lib/work-schedule";
import type { TablesUpdate } from "@/integrations/supabase/types";

export type WorkScheduleRow = {
  id: string;
  user_id: string;
  project_id: string | null;
  budget_id: string | null;
  client_id: string | null;
  title: string;
  service_type: string | null;
  address: string | null;
  scheduled_date: string;
  start_time: string | null;
  end_time: string | null;
  priority: WorkPriority | string;
  assignee: string | null;
  status: WorkStatus | string;
  notes: string | null;
  checklist: unknown;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
  client?: { id: string; name: string; phone: string | null; whatsapp: string | null; address: string | null; city: string | null } | null;
  project?: { id: string; name: string; address: string | null; service_type: string | null; status: string; checklist: unknown } | null;
  budget?: { id: string; title: string; grand_total: number; status: string; version: number } | null;
};

const SELECT = `
  *,
  client:clients(id, name, phone, whatsapp, address, city),
  project:projects(id, name, address, service_type, status, checklist),
  budget:budgets(id, title, grand_total, status, version)
`;

export function useWorkSchedules() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["work-schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_schedules")
        .select(SELECT)
        .order("scheduled_date", { ascending: true })
        .order("start_time", { ascending: true, nullsFirst: true });
      if (error) throw error;
      return (data ?? []) as unknown as WorkScheduleRow[];
    },
  });

  const list = useMemo(() => data ?? [], [data]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["work-schedules"] });
  };

  const updateWork = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: TablesUpdate<"work_schedules"> }) => {
      const { error } = await supabase.from("work_schedules").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Agenda atualizada");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deleteWork = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("work_schedules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Agendamento removido");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return { list, isLoading, updateWork, deleteWork, invalidate };
}

/** Muda o status e registra início/fim reais. */
export function statusPatch(status: WorkStatus) {
  const patch: TablesUpdate<"work_schedules"> = { status };
  if (status === "em_andamento") patch.started_at = new Date().toISOString();
  if (status === "concluida") patch.finished_at = new Date().toISOString();
  return patch;
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { checklistFromProject, osStatusFromWork, type OSChecklistItem } from "@/lib/service-order";

const supabase = supabaseClient as any;

export type ServiceOrderRow = {
  id: string;
  user_id: string;
  os_number: string;
  project_id: string | null;
  client_id: string | null;
  budget_id: string | null;
  work_id: string | null;
  issued_at: string;
  status: string;
  priority: string;
  due_date: string | null;
  service_types: string | null;
  service_description: string | null;
  technical_manager: string | null;
  electrician: string | null;
  team: string | null;
  location: string | null;
  technical_notes: string | null;
  occurrences: string | null;
  pending_items: string | null;
  execution_checklist: unknown;
  client_signature_name: string | null;
  client_signature_data: string | null;
  client_signed_at: string | null;
  worker_signature_name: string | null;
  worker_signature_data: string | null;
  worker_signed_at: string | null;
  created_at: string;
  updated_at: string;
  client?: { id: string; name: string; phone: string | null; whatsapp: string | null; email: string | null; document: string | null; address: string | null; city: string | null; state: string | null } | null;
  project?: { id: string; name: string; address: string | null; service_type: string | null; status: string; checklist: unknown; notes: string | null; description: string | null } | null;
  budget?: { id: string; title: string; grand_total: number; materials_total: number; services_total: number; status: string; version: number; observations: string | null } | null;
  work?: { id: string; scheduled_date: string; start_time: string | null; end_time: string | null; status: string; priority: string; assignee: string | null; notes: string | null } | null;
};

const SELECT = `
  *,
  client:clients(id, name, phone, whatsapp, email, document, address, city, state),
  project:projects(id, name, address, service_type, status, checklist, notes, description),
  budget:budgets(id, title, grand_total, materials_total, services_total, status, version, observations),
  work:work_schedules(id, scheduled_date, start_time, end_time, status, priority, assignee, notes)
`;

/** Registro na linha do tempo da OS. */
export async function logOSEvent(
  serviceOrderId: string,
  eventType: string,
  description?: string | null,
  metadata: Record<string, unknown> = {}
) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return;
  await supabase.from("service_order_events").insert({
    user_id: uid,
    service_order_id: serviceOrderId,
    event_type: eventType,
    description: description ?? null,
    metadata,
  });
}

export function useServiceOrders() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["service-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_orders")
        .select(SELECT)
        .order("issued_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ServiceOrderRow[];
    },
  });

  const deleteOrder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-orders"] });
      toast.success("Ordem de serviço excluída");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return { list: data ?? [], isLoading, deleteOrder };
}

export function useServiceOrder(id?: string | null) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["service-order", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("service_orders").select(SELECT).eq("id", id).maybeSingle();
      if (error) throw error;
      return (data ?? null) as ServiceOrderRow | null;
    },
  });

  const events = useQuery({
    queryKey: ["service-order-events", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_order_events")
        .select("*")
        .eq("service_order_id", id)
        .order("occurred_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as {
        id: string;
        event_type: string;
        description: string | null;
        metadata: unknown;
        occurred_at: string;
      }[];
    },
  });

  const patch = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      const { error } = await supabase.from("service_orders").update(values).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-order", id] });
      qc.invalidateQueries({ queryKey: ["service-orders"] });
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const refetchEvents = () => qc.invalidateQueries({ queryKey: ["service-order-events", id] });

  return { order: data ?? null, isLoading, events: events.data ?? [], patch, refetchEvents };
}

/** Itens (materiais e serviços) do orçamento vinculado à OS. */
export function useServiceOrderItems(budgetId?: string | null) {
  return useQuery({
    queryKey: ["budget-items", budgetId],
    enabled: !!budgetId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("budget_items")
        .select("*")
        .eq("budget_id", budgetId)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as {
        id: string;
        item_kind: string;
        description: string;
        unit: string;
        quantity: number;
        unit_price: number;
        total: number;
        origin: string | null;
        supplied_by: string;
      }[];
    },
  });
}

/** Levantamento (ambientes + pontos) do projeto vinculado. */
export function useServiceOrderSurvey(projectId?: string | null) {
  const rooms = useQuery({
    queryKey: ["rooms", projectId],
    enabled: !!projectId,
    queryFn: async () =>
      (await supabase.from("rooms").select("*").eq("project_id", projectId).order("created_at")).data ?? [],
  });
  const points = useQuery({
    queryKey: ["points", projectId],
    enabled: !!projectId,
    queryFn: async () =>
      (await supabase.from("electrical_points").select("*").eq("project_id", projectId).order("created_at")).data ?? [],
  });
  return { rooms: (rooms.data ?? []) as any[], points: (points.data ?? []) as any[] };
}

type CreateArgs = {
  budgetId: string;
  projectId?: string | null;
  clientId?: string | null;
  workId?: string | null;
};

/** Gera uma nova OS a partir de um orçamento aprovado/assinado. */
export function useCreateServiceOrder() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ budgetId, projectId, clientId, workId }: CreateArgs) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada. Entre novamente.");

      // Evita duplicidade: uma OS por orçamento
      const { data: existing } = await supabase
        .from("service_orders")
        .select("id, os_number")
        .eq("budget_id", budgetId)
        .maybeSingle();
      if (existing) return existing as { id: string; os_number: string };

      const { data: numberData, error: numErr } = await supabase.rpc("next_service_order_number");
      if (numErr) throw numErr;

      // Dados do projeto / agenda para preencher a OS automaticamente
      const [projectRes, workRes, profileRes] = await Promise.all([
        projectId
          ? supabase.from("projects").select("*").eq("id", projectId).maybeSingle()
          : Promise.resolve({ data: null }),
        workId
          ? supabase.from("work_schedules").select("*").eq("id", workId).maybeSingle()
          : supabase
              .from("work_schedules")
              .select("*")
              .eq("budget_id", budgetId)
              .order("scheduled_date", { ascending: true })
              .limit(1)
              .maybeSingle(),
        supabase.from("profiles").select("full_name, company_name").maybeSingle(),
      ]);

      const project = projectRes?.data as any;
      const work = workRes?.data as any;
      const profile = profileRes?.data as any;

      const checklist: OSChecklistItem[] = checklistFromProject(project?.checklist);

      const { data: created, error } = await supabase
        .from("service_orders")
        .insert({
          user_id: uid,
          os_number: numberData as string,
          budget_id: budgetId,
          project_id: projectId ?? project?.id ?? null,
          client_id: clientId ?? project?.client_id ?? null,
          work_id: work?.id ?? null,
          status: work ? osStatusFromWork(work.status) : "aberta",
          priority: work?.priority ?? "media",
          due_date: work?.scheduled_date ?? null,
          service_types: project?.service_type ?? null,
          service_description: project?.description ?? null,
          technical_manager: profile?.full_name ?? profile?.company_name ?? null,
          electrician: work?.assignee ?? null,
          location: project?.address ?? work?.address ?? null,
          execution_checklist: checklist,
        })
        .select("id, os_number")
        .single();
      if (error) throw error;

      await logOSEvent(created.id, "created", `Ordem de serviço ${created.os_number} gerada a partir do orçamento.`);
      if (work) {
        await logOSEvent(created.id, "scheduled", `Obra agendada para ${work.scheduled_date}.`);
      }
      return created as { id: string; os_number: string };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["service-orders"] });
      toast.success(`Ordem de serviço ${res.os_number} pronta!`);
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });
}

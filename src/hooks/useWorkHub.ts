import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { logOSEvent } from "@/hooks/useServiceOrders";
import { logFinanceChange } from "@/lib/finance-audit";
import type { OSChecklistItem } from "@/lib/service-order";

const supabase = supabaseClient as any;

/** Marca única do encerramento — garante 1 registro por obra, sem duplicidade. */
export const CLOSURE_TAG = "#encerramento";
export const CLOSURE_PAYMENT_NOTE = "Recebimento no encerramento da obra";

/** Localiza o pagamento gerado pelo encerramento (se já existir). */
export function findClosurePayment(payments: any[] | undefined) {
  return (payments ?? []).find((p) => String(p?.notes ?? "").includes(CLOSURE_TAG)) ?? null;
}

export type HubScopeKind = "os" | "project" | "work";


export type WorkClosurePayload = {
  serviceResults: Record<string, { state: "concluido" | "parcial" | "nao_executado"; reason: string }>;
  checklist: OSChecklistItem[];
  notes: { technical: string; recommendations: string; maintenance: string; pending: string };
  signatures: { clientName: string; clientData: string | null; workerName: string; workerData: string | null };
  payment: { amount: number; method: string; notes?: string } | null;
  warranty: { months: number; terms: string };
};

export type HubItem = {
  id: string;
  budget_id: string;
  item_kind: string;
  description: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total: number;
  origin: string | null;
  supplied_by: string;
  sort_order: number;
};

/** Recalcula os totais do orçamento a partir dos itens atuais. */
async function recalcBudget(budgetId: string) {
  const [{ data: items }, { data: budget }] = await Promise.all([
    supabase.from("budget_items").select("item_kind, total").eq("budget_id", budgetId),
    supabase.from("budgets").select("discount_type, discount_value, extra_cost").eq("id", budgetId).maybeSingle(),
  ]);
  const list = (items ?? []) as { item_kind: string; total: number }[];
  const materials = list.filter((i) => i.item_kind === "material").reduce((s, i) => s + (Number(i.total) || 0), 0);
  const services = list.filter((i) => i.item_kind !== "material").reduce((s, i) => s + (Number(i.total) || 0), 0);
  const subtotal = materials + services;
  const discountValue = Number(budget?.discount_value) || 0;
  const discount = budget?.discount_type === "percentual" ? (subtotal * discountValue) / 100 : discountValue;
  const grand = Math.max(0, subtotal - discount + (Number(budget?.extra_cost) || 0));

  await supabase
    .from("budgets")
    .update({ materials_total: materials, services_total: services, grand_total: grand })
    .eq("id", budgetId);
}

/**
 * Central da Obra: resolve o contexto completo (OS, projeto, obra agendada,
 * orçamento e cliente) a partir de qualquer ponto de entrada.
 */
export function useWorkHub(kind: HubScopeKind, id: string) {
  const qc = useQueryClient();

  const scope = useQuery({
    queryKey: ["work-hub-scope", kind, id],
    queryFn: async () => {
      let order: any = null;
      let project: any = null;
      let work: any = null;
      let budget: any = null;

      if (kind === "os") {
        order = (await supabase.from("service_orders").select("*").eq("id", id).maybeSingle()).data;
      } else if (kind === "project") {
        project = (await supabase.from("projects").select("*").eq("id", id).maybeSingle()).data;
        order = (
          await supabase.from("service_orders").select("*").eq("project_id", id).order("issued_at").limit(1).maybeSingle()
        ).data;
      } else {
        work = (await supabase.from("work_schedules").select("*").eq("id", id).maybeSingle()).data;
        order = work
          ? (
              await supabase
                .from("service_orders")
                .select("*")
                .or([`work_id.eq.${work.id}`, work.budget_id ? `budget_id.eq.${work.budget_id}` : null].filter(Boolean).join(","))
                .limit(1)
                .maybeSingle()
            ).data
          : null;
      }

      const projectId = project?.id ?? order?.project_id ?? work?.project_id ?? null;
      if (!project && projectId) {
        project = (await supabase.from("projects").select("*").eq("id", projectId).maybeSingle()).data;
      }

      const budgetId = order?.budget_id ?? work?.budget_id ?? null;
      if (budgetId) {
        budget = (await supabase.from("budgets").select("*").eq("id", budgetId).maybeSingle()).data;
      } else if (projectId) {
        budget = (
          await supabase
            .from("budgets")
            .select("*")
            .eq("project_id", projectId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        ).data;
      }

      if (!work) {
        const filter = order?.work_id
          ? supabase.from("work_schedules").select("*").eq("id", order.work_id)
          : projectId
            ? supabase.from("work_schedules").select("*").eq("project_id", projectId).order("scheduled_date").limit(1)
            : null;
        work = filter ? (await filter.maybeSingle()).data : null;
      }

      const clientId = order?.client_id ?? project?.client_id ?? budget?.client_id ?? work?.client_id ?? null;
      const client = clientId
        ? (await supabase.from("clients").select("*").eq("id", clientId).maybeSingle()).data
        : null;

      return { order, project, work, budget, client };
    },
  });

  const ctx = scope.data;
  const budgetId: string | null = ctx?.budget?.id ?? null;
  const projectId: string | null = ctx?.project?.id ?? null;
  const orderId: string | null = ctx?.order?.id ?? null;
  const workId: string | null = ctx?.work?.id ?? null;

  const itemsQuery = useQuery({
    queryKey: ["hub-items", budgetId],
    enabled: !!budgetId,
    queryFn: async () =>
      ((await supabase.from("budget_items").select("*").eq("budget_id", budgetId).order("sort_order")).data ??
        []) as HubItem[],
  });

  const occurrencesQuery = useQuery({
    queryKey: ["hub-occurrences", projectId, orderId],
    enabled: !!(projectId || orderId),
    queryFn: async () => {
      const or = [projectId ? `project_id.eq.${projectId}` : null, orderId ? `service_order_id.eq.${orderId}` : null]
        .filter(Boolean)
        .join(",");
      const { data } = await supabase
        .from("work_occurrences")
        .select("*")
        .or(or)
        .order("occurred_at", { ascending: false });
      return (data ?? []) as any[];
    },
  });

  const paymentsQuery = useQuery({
    queryKey: ["hub-payments", projectId, budgetId],
    enabled: !!(projectId || budgetId),
    queryFn: async () => {
      const or = [projectId ? `project_id.eq.${projectId}` : null, budgetId ? `budget_id.eq.${budgetId}` : null]
        .filter(Boolean)
        .join(",");
      const { data } = await supabase.from("work_payments").select("*").or(or).order("paid_at", { ascending: false });
      return (data ?? []) as any[];
    },
  });

  const photosQuery = useQuery({
    queryKey: ["hub-photos", projectId, budgetId],
    enabled: !!(projectId || budgetId),
    queryFn: async () => {
      const or = [projectId ? `project_id.eq.${projectId}` : null, budgetId ? `budget_id.eq.${budgetId}` : null]
        .filter(Boolean)
        .join(",");
      const { data } = await supabase.from("project_photos").select("*").or(or).order("created_at");
      return (data ?? []) as any[];
    },
  });

  const timerEventsQuery = useQuery({
    queryKey: ["hub-timer-events", workId],
    enabled: !!workId,
    queryFn: async () =>
      ((await supabase.from("work_time_events").select("*").eq("work_id", workId).order("occurred_at")).data ??
        []) as any[],
  });

  const osEventsQuery = useQuery({
    queryKey: ["hub-os-events", orderId],
    enabled: !!orderId,
    queryFn: async () =>
      ((await supabase.from("service_order_events").select("*").eq("service_order_id", orderId).order("occurred_at"))
        .data ?? []) as any[],
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["work-hub-scope"] });
    qc.invalidateQueries({ queryKey: ["hub-items"] });
    qc.invalidateQueries({ queryKey: ["hub-occurrences"] });
    qc.invalidateQueries({ queryKey: ["hub-payments"] });
    qc.invalidateQueries({ queryKey: ["hub-photos"] });
    qc.invalidateQueries({ queryKey: ["hub-timer-events"] });
    qc.invalidateQueries({ queryKey: ["hub-os-events"] });
    qc.invalidateQueries({ queryKey: ["budgets"] });
    qc.invalidateQueries({ queryKey: ["finance-overview"] });
  };

  /* ------------------------------ mutations ------------------------------ */

  const saveItem = useMutation({
    mutationFn: async (item: Partial<HubItem> & { id?: string; item_kind: string }) => {
      if (!budgetId) throw new Error("Nenhum orçamento vinculado a esta obra.");
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unit_price) || 0;
      const payload = {
        description: item.description ?? "",
        unit: item.unit || "un",
        quantity,
        unit_price: unitPrice,
        total: quantity * unitPrice,
        item_kind: item.item_kind,
        supplied_by: item.supplied_by || "electrician",
      };
      if (item.id) {
        const { error } = await supabase.from("budget_items").update(payload).eq("id", item.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("budget_items")
          .insert({ ...payload, user_id: uid, budget_id: budgetId, origin: "manual", sort_order: 999 });
        if (error) throw error;
      }
      await recalcBudget(budgetId);
      if (orderId) {
        await logOSEvent(
          orderId,
          "note",
          `${item.item_kind === "material" ? "Material" : "Serviço"} ${item.id ? "atualizado" : "adicionado"}: ${payload.description} (${quantity} ${payload.unit}).`
        );
      }
    },
    onSuccess: () => {
      invalidateAll();
      toast.success("Orçamento atualizado");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deleteItem = useMutation({
    mutationFn: async (item: HubItem) => {
      const { error } = await supabase.from("budget_items").delete().eq("id", item.id);
      if (error) throw error;
      if (budgetId) await recalcBudget(budgetId);
      if (orderId) await logOSEvent(orderId, "note", `Item removido: ${item.description}.`);
    },
    onSuccess: () => {
      invalidateAll();
      toast.success("Item removido");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const toggleServiceDone = useMutation({
    mutationFn: async (serviceId: string) => {
      if (!orderId) throw new Error("Gere a Ordem de Serviço para controlar a conclusão dos serviços.");
      const current: string[] = Array.isArray(ctx?.order?.completed_services) ? ctx!.order!.completed_services : [];
      const next = current.includes(serviceId) ? current.filter((s) => s !== serviceId) : [...current, serviceId];
      const { error } = await supabase.from("service_orders").update({ completed_services: next }).eq("id", orderId);
      if (error) throw error;
      const done = next.includes(serviceId);
      const label = itemsQuery.data?.find((i) => i.id === serviceId)?.description ?? "Serviço";
      await logOSEvent(orderId, "note", `${label} marcado como ${done ? "concluído" : "pendente"}.`);
    },
    onSuccess: () => invalidateAll(),
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const saveOccurrence = useMutation({
    mutationFn: async (values: { id?: string; kind: string; description: string; responsible?: string | null }) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (values.id) {
        const { error } = await supabase
          .from("work_occurrences")
          .update({ kind: values.kind, description: values.description, responsible: values.responsible ?? null })
          .eq("id", values.id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from("work_occurrences").insert({
        user_id: uid,
        project_id: projectId,
        work_id: workId,
        service_order_id: orderId,
        budget_id: budgetId,
        kind: values.kind,
        description: values.description,
        responsible: values.responsible ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      toast.success("Ocorrência registrada");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deleteOccurrence = useMutation({
    mutationFn: async (occId: string) => {
      const { error } = await supabase.from("work_occurrences").delete().eq("id", occId);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(),
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const savePayment = useMutation({
    mutationFn: async (values: { id?: string; amount: number; method: string; paid_at: string; paid_time?: string | null; notes?: string | null }) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      const payload = {
        amount: Number(values.amount) || 0,
        method: values.method,
        paid_at: values.paid_at,
        paid_time: values.paid_time || null,
        notes: values.notes ?? null,
      };
      if (values.id) {
        const { error } = await supabase.from("work_payments").update(payload).eq("id", values.id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from("work_payments").insert({
        ...payload,
        user_id: uid,
        project_id: projectId,
        client_id: ctx?.client?.id ?? null,
        budget_id: budgetId,
        service_order_id: orderId,
        work_id: workId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      toast.success("Pagamento registrado");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const deletePayment = useMutation({
    mutationFn: async (payId: string) => {
      const { error } = await supabase.from("work_payments").delete().eq("id", payId);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(),
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const patchOrder = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (!orderId) throw new Error("Nenhuma Ordem de Serviço vinculada.");
      const { error } = await supabase.from("service_orders").update(values).eq("id", orderId);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(),
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const patchWork = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (!workId) throw new Error("Nenhuma obra agendada.");
      const { error } = await supabase.from("work_schedules").update(values).eq("id", workId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      toast.success("Agenda atualizada");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  /** Encerramento padronizado da obra (Assistente de Encerramento). */
  const finalizeWork = useMutation({
    mutationFn: async (payload: WorkClosurePayload) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      const now = new Date().toISOString();

      const doneIds = Object.entries(payload.serviceResults)
        .filter(([, r]) => r.state === "concluido")
        .map(([sid]) => sid);

      const pendingList = Object.entries(payload.serviceResults)
        .filter(([, r]) => r.state !== "concluido")
        .map(([sid, r]) => {
          const label = itemsQuery.data?.find((i) => i.id === sid)?.description ?? "Serviço";
          return `${r.state === "parcial" ? "Parcialmente concluído" : "Não executado"}: ${label} — ${r.reason}`;
        });

      // 1. Ordem de Serviço: conferência, checklist, observações, assinaturas e garantia
      if (orderId) {
        const update: Record<string, unknown> = {
          status: "concluida",
          completed_services: doneIds,
          execution_checklist: payload.checklist,
          technical_notes: payload.notes.technical || null,
          pending_items: [pendingList.join("\n"), payload.notes.pending].filter(Boolean).join("\n") || null,
          occurrences: [payload.notes.recommendations, payload.notes.maintenance].filter(Boolean).join("\n") || null,
          warranty_months: payload.warranty.months,
          warranty_terms: payload.warranty.terms || null,
        };
        if (payload.payment?.method) update['payment_method'] = payload.payment.method;
        if (payload.signatures.clientData) {
          update['client_signature_name'] = payload.signatures.clientName;
          update['client_signature_data'] = payload.signatures.clientData;
          update['client_signed_at'] = now;
        }
        if (payload.signatures.workerData) {
          update['worker_signature_name'] = payload.signatures.workerName;
          update['worker_signature_data'] = payload.signatures.workerData;
          update['worker_signed_at'] = now;
        }
        const { error } = await supabase.from("service_orders").update(update).eq("id", orderId);
        if (error) throw error;

        if (payload.signatures.clientData)
          await logOSEvent(orderId, "signed_client", `Cliente ${payload.signatures.clientName} assinou o encerramento.`);
        if (payload.signatures.workerData)
          await logOSEvent(orderId, "signed_worker", `Responsável ${payload.signatures.workerName} assinou o encerramento.`);
        const alreadyFinished = ((osEventsQuery.data ?? []) as any[]).some((e) => e.event_type === "finished");
        await logOSEvent(
          orderId,
          "finished",
          alreadyFinished
            ? "Encerramento da obra atualizado (dados revisados, sem novo lançamento financeiro)."
            : "Obra encerrada pelo Assistente de Encerramento."
        );

      }

      // 2. Justificativas viram ocorrências rastreáveis (atualiza a existente, nunca duplica)
      const existingOccurrences = (occurrencesQuery.data ?? []) as any[];
      for (const [sid, r] of Object.entries(payload.serviceResults)) {
        const label = itemsQuery.data?.find((i) => i.id === sid)?.description ?? "Serviço";
        const tag = `${CLOSURE_TAG}${sid}`;
        const existing = existingOccurrences.find((o) => String(o.description ?? "").includes(tag));
        if (r.state === "concluido") {
          if (existing) await supabase.from("work_occurrences").delete().eq("id", existing.id);
          continue;
        }
        const description = `${r.state === "parcial" ? "⚠ Parcialmente concluído" : "✖ Não executado"} — ${label}: ${r.reason} ${tag}`;
        const kind = r.state === "parcial" ? "problema_tecnico" : "geral";
        const responsible = ctx?.work?.assignee ?? ctx?.order?.electrician ?? null;
        if (existing) {
          await supabase.from("work_occurrences").update({ description, kind, responsible }).eq("id", existing.id);
        } else {
          await supabase.from("work_occurrences").insert({
            user_id: uid,
            project_id: projectId,
            work_id: workId,
            service_order_id: orderId,
            budget_id: budgetId,
            kind,
            description,
            responsible,
          });
        }
      }

      // 3. Pagamento do encerramento: um único registro por obra (cria ou atualiza)
      const closurePayment = findClosurePayment(paymentsQuery.data as any[]);
      const closureAmount = payload.payment?.amount ?? 0;
      const closureNotes = payload.payment?.notes || CLOSURE_PAYMENT_NOTE;
      if (closureAmount > 0) {
        const values = {
          amount: closureAmount,
          method: payload.payment!.method,
          notes: closureNotes.includes(CLOSURE_TAG) ? closureNotes : `${closureNotes} ${CLOSURE_TAG}`,
        };
        if (closurePayment) {
          const { error } = await supabase.from("work_payments").update(values).eq("id", closurePayment.id);
          if (error) throw error;
          if (Number(closurePayment.amount) !== closureAmount) {
            await logFinanceChange({
              projectId,
              entity: "payment",
              entityId: closurePayment.id,
              action: "update",
              field: "amount",
              oldValue: Number(closurePayment.amount) || 0,
              newValue: closureAmount,
              metadata: { origem: "encerramento da obra" },
            });
          }
        } else {
          const { data: created, error } = await supabase
            .from("work_payments")
            .insert({
              ...values,
              user_id: uid,
              project_id: projectId,
              client_id: ctx?.client?.id ?? null,
              budget_id: budgetId,
              service_order_id: orderId,
              work_id: workId,
              paid_at: now.slice(0, 10),
            })
            .select("id")
            .maybeSingle();
          if (error) throw error;
          await logFinanceChange({
            projectId,
            entity: "payment",
            entityId: created?.id ?? null,
            action: "create",
            field: "amount",
            newValue: closureAmount,
            metadata: { origem: "encerramento da obra" },
          });
        }
      }


      // 4. Cronômetro e agenda
      if (workId) {
        if (ctx?.work?.timer_state !== "finished") {
          await supabase.from("work_time_events").insert({
            user_id: uid,
            work_id: workId,
            event_type: "finish",
            note: "Encerramento da obra concluído pelo assistente.",
            occurred_at: now,
          });
        }
        await supabase
          .from("work_schedules")
          .update({ status: "concluida", timer_state: "finished", finished_at: now })
          .eq("id", workId);
      }

      // 5. Projeto e orçamento
      if (projectId) {
        await supabase.from("projects").update({ status: "concluido" }).eq("id", projectId);
        await supabase.from("project_history").insert({
          user_id: uid,
          project_id: projectId,
          action: "Obra encerrada",
          details: `Encerramento padronizado concluído em ${now}.`,
        });
      }
      if (budgetId) await supabase.from("budgets").update({ status: "concluido" }).eq("id", budgetId);
    },
    onSuccess: () => {
      invalidateAll();
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      qc.invalidateQueries({ queryKey: ["work-time-events"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Obra encerrada e documentada ✔");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const items = itemsQuery.data ?? [];
  const materials = useMemo(() => items.filter((i) => i.item_kind === "material"), [items]);
  const services = useMemo(() => items.filter((i) => i.item_kind !== "material"), [items]);

  return {
    isLoading: scope.isLoading,
    order: ctx?.order ?? null,
    project: ctx?.project ?? null,
    work: ctx?.work ?? null,
    budget: ctx?.budget ?? null,
    client: ctx?.client ?? null,
    items,
    materials,
    services,
    occurrences: occurrencesQuery.data ?? [],
    payments: paymentsQuery.data ?? [],
    photos: photosQuery.data ?? [],
    timerEvents: timerEventsQuery.data ?? [],
    osEvents: osEventsQuery.data ?? [],
    completedServiceIds: (Array.isArray(ctx?.order?.completed_services) ? ctx!.order!.completed_services : []) as string[],
    saveItem,
    deleteItem,
    toggleServiceDone,
    saveOccurrence,
    deleteOccurrence,
    savePayment,
    deletePayment,
    patchOrder,
    patchWork,
    finalizeWork,
    invalidateAll,
  };
}

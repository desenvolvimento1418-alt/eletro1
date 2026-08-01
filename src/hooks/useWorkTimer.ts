import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  computeTimer,
  type WorkEventType,
  type WorkTimeEvent,
} from "@/lib/work-timer";

type LogInput = {
  type: WorkEventType;
  reason?: string | null;
  note?: string | null;
};

/**
 * Cronômetro de uma obra. O estado é sempre derivado dos timestamps
 * gravados no banco — minimizar o app ou trocar de aparelho não afeta o tempo.
 */
export function useWorkTimer(workId?: string | null) {
  const qc = useQueryClient();
  const [tick, setTick] = useState(() => Date.now());

  const { data, isLoading } = useQuery({
    queryKey: ["work-time-events", workId],
    enabled: !!workId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_time_events")
        .select("id, work_id, event_type, reason, note, metadata, occurred_at")
        .eq("work_id", workId!)
        .order("occurred_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as WorkTimeEvent[];
    },
  });

  const events = useMemo(() => data ?? [], [data]);
  const summary = useMemo(() => computeTimer(events, tick), [events, tick]);

  // atualiza o mostrador a cada segundo apenas quando há contagem em curso
  useEffect(() => {
    if (summary.state !== "running" && summary.state !== "paused") return;
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    const onVisible = () => setTick(Date.now());
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [summary.state]);

  const log = useMutation({
    mutationFn: async ({ type, reason, note }: LogInput) => {
      if (!workId) throw new Error("Obra não informada");
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Sessão expirada");

      const occurred_at = new Date().toISOString();
      const { error } = await supabase.from("work_time_events").insert({
        user_id: uid,
        work_id: workId,
        event_type: type,
        reason: reason ?? null,
        note: note ?? null,
        occurred_at,
      });
      if (error) throw error;

      // integração com a Agenda de Obras
      const patch: Record<string, unknown> = {};
      if (type === "start") {
        patch['status'] = "em_andamento";
        patch['timer_state'] = "running";
        patch['started_at'] = occurred_at;
      } else if (type === "pause") {
        patch['status'] = reason === "Aguardando material" ? "aguardando_material" : "pausada";
        patch['timer_state'] = "paused";
      } else if (type === "resume") {
        patch['status'] = "em_andamento";
        patch['timer_state'] = "running";
      } else if (type === "finish") {
        patch['status'] = "concluida";
        patch['timer_state'] = "finished";
        patch['finished_at'] = occurred_at;
      }
      if (Object.keys(patch).length > 0) {
        const { error: upErr } = await supabase
          .from("work_schedules")
          .update(patch as never)
          .eq("id", workId);
        if (upErr) throw upErr;
      }
      return type;
    },
    onSuccess: (type) => {
      qc.invalidateQueries({ queryKey: ["work-time-events", workId] });
      qc.invalidateQueries({ queryKey: ["work-schedules"] });
      setTick(Date.now());
      const msg: Record<string, string> = {
        start: "Obra iniciada ▶",
        pause: "Obra pausada ⏸",
        resume: "Obra retomada ▶",
        finish: "Obra finalizada ⏹",
        note: "Observação registrada",
        photo: "Registro de foto adicionado",
        status: "Status registrado",
      };
      toast.success(msg[type] ?? "Registro salvo");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  return { events, summary, isLoading, log };
}

/** Registro avulso na linha do tempo (fotos, observações, mudanças de status). */
export async function logWorkEvent(
  workId: string,
  type: WorkEventType,
  fields: { reason?: string | null; note?: string | null } = {}
) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return;
  await supabase.from("work_time_events").insert({
    user_id: uid,
    work_id: workId,
    event_type: type,
    reason: fields.reason ?? null,
    note: fields.note ?? null,
  });
}

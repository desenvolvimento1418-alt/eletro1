import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { computeTimer, fmtHoursShort, type WorkTimeEvent } from "@/lib/work-timer";
import { plannedMinutesFrom } from "@/lib/work-timer";
import type { WorkScheduleRow } from "@/hooks/useWorkSchedules";

/** Indicadores agregados de tempo das obras exibidas na agenda. */
export function ScheduleTimeDashboard({ works }: { works: WorkScheduleRow[] }) {
  const { data: events = [] } = useQuery({
    queryKey: ["work-time-events", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_time_events")
        .select("id, work_id, event_type, reason, note, metadata, occurred_at")
        .order("occurred_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as WorkTimeEvent[];
    },
  });

  const totals = useMemo(() => {
    const byWork = new Map<string, WorkTimeEvent[]>();
    for (const e of events) {
      const arr = byWork.get(e.work_id) ?? [];
      arr.push(e);
      byWork.set(e.work_id, arr);
    }
    let plannedMs = 0;
    let netMs = 0;
    let pausedMs = 0;
    let running = 0;
    for (const w of works) {
      const planned =
        (w as { planned_minutes?: number | null }).planned_minutes ??
        plannedMinutesFrom(w.start_time, w.end_time);
      if (planned) plannedMs += planned * 60_000;
      const s = computeTimer(byWork.get(w.id) ?? []);
      netMs += s.netMs;
      pausedMs += s.pausedMs;
      if (s.state === "running") running += 1;
    }
    return { plannedMs, netMs, pausedMs, running };
  }, [events, works]);

  return (
    <Card>
      <CardContent className="p-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Item label="Tempo previsto" value={fmtHoursShort(totals.plannedMs)} />
        <Item label="Tempo executado" value={fmtHoursShort(totals.netMs)} tone="success" />
        <Item label="Tempo parado" value={fmtHoursShort(totals.pausedMs)} tone="warning" />
        <Item
          label="Horas trabalhadas"
          value={(totals.netMs / 3_600_000).toFixed(2).replace(".", ",")}
          tone="primary"
        />
        {totals.running > 0 && (
          <p className="col-span-2 sm:col-span-4 text-[11px] text-success font-semibold text-center">
            ▶ {totals.running} obra(s) com cronômetro em execução agora
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Item({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "warning" | "primary" | "success";
}) {
  const cls =
    tone === "warning"
      ? "text-warning"
      : tone === "primary"
        ? "text-primary"
        : tone === "success"
          ? "text-success"
          : "";
  return (
    <div className="rounded-md border border-border p-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-sm font-bold ${cls}`}>{value}</p>
    </div>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarDays, Timer } from "lucide-react";
import { WorkTimerPanel } from "@/components/schedule/WorkTimerPanel";
import { ScheduleWorkDialog } from "@/components/schedule/ScheduleWorkDialog";
import { fmtDayLong, timeRange, workStatusMeta } from "@/lib/work-schedule";
import { plannedMinutesFrom } from "@/lib/work-timer";

type Props = {
  projectId: string;
  projectName: string;
  clientId?: string | null;
  address?: string | null;
  serviceType?: string | null;
};

/** Aba "Execução": cronômetro da obra sincronizado com a Agenda de Obras. */
export function ProjectExecutionTab({ projectId, projectName, clientId, address, serviceType }: Props) {
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const { data: works = [], isLoading } = useQuery({
    queryKey: ["work-schedules", "by-project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_schedules")
        .select("id, title, scheduled_date, start_time, end_time, status, planned_minutes")
        .eq("project_id", projectId)
        .order("scheduled_date", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando execução…</p>;

  if (works.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center space-y-3">
          <Timer className="h-8 w-8 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Este projeto ainda não está agendado. Agende a obra para liberar o cronômetro de execução.
          </p>
          <Button onClick={() => setScheduleOpen(true)}>
            <CalendarDays className="h-4 w-4 mr-1" /> Agendar Obra
          </Button>
          <ScheduleWorkDialog
            open={scheduleOpen}
            onOpenChange={setScheduleOpen}
            prefill={{
              title: projectName,
              project_id: projectId,
              client_id: clientId ?? null,
              address: address ?? null,
              service_type: serviceType ?? null,
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {works.map((w) => {
        const meta = workStatusMeta(w.status as string);
        const planned =
          (w as { planned_minutes?: number | null }).planned_minutes ??
          plannedMinutesFrom(w.start_time, w.end_time);
        return (
          <div key={w.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">{w.title}</span>
              <span className="text-muted-foreground capitalize">{fmtDayLong(w.scheduled_date)}</span>
              <span className="text-muted-foreground">{timeRange(w.start_time, w.end_time)}</span>
              <span className={`text-[11px] px-2 py-0.5 rounded font-semibold ${meta.badge}`}>
                {meta.icon} {meta.label}
              </span>
            </div>
            <WorkTimerPanel workId={w.id} plannedMinutes={planned} />
          </div>
        );
      })}
    </div>
  );
}

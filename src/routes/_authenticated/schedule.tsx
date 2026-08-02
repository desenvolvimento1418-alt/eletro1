import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Plus, User, Filter, X } from "lucide-react";
import { CalendarSkeleton } from "@/components/ui/skeletons";
import { Fab } from "@/components/ui/fab";
import { useWorkSchedules, statusPatch, type WorkScheduleRow } from "@/hooks/useWorkSchedules";
import { ScheduleWorkDialog } from "@/components/schedule/ScheduleWorkDialog";
import { WorkDetailDialog } from "@/components/schedule/WorkDetailDialog";
import { ScheduleTimeDashboard } from "@/components/schedule/ScheduleTimeDashboard";
import {
  WORK_STATUS,
  WEEKDAYS_SHORT,
  addDays,
  addMonths,
  endOfMonth,
  fmtDayLong,
  fmtMonthLabel,
  parseISODate,
  priorityMeta,
  reminderFor,
  startOfMonth,
  startOfWeek,
  timeRange,
  toISODate,
  todayISO,
  workStatusMeta,
} from "@/lib/work-schedule";

export const Route = createFileRoute("/_authenticated/schedule")({
  head: () => ({
    meta: [
      { title: "Agenda de Obras — Ajuda Eletricista Pro" },
      {
        name: "description",
        content:
          "Organize a execução das obras aprovadas: agenda diária, semanal e mensal, status, prioridades e lembretes.",
      },
      { property: "og:title", content: "Agenda de Obras — Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content: "Agenda diária, semanal e mensal das obras, com status, responsáveis e lembretes automáticos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SchedulePage,
});

type ViewMode = "dia" | "semana" | "mes";

function SchedulePage() {
  const { list, isLoading, updateWork, deleteWork } = useWorkSchedules();
  const [view, setView] = useState<ViewMode>("semana");
  const [cursor, setCursor] = useState<Date>(new Date());
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<WorkScheduleRow | null>(null);
  const [selected, setSelected] = useState<WorkScheduleRow | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [fStatus, setFStatus] = useState("todos");
  const [fClient, setFClient] = useState("todos");
  const [fService, setFService] = useState("todos");
  const [fAssignee, setFAssignee] = useState("todos");
  const [fSearch, setFSearch] = useState("");

  const clients = useMemo(
    () => Array.from(new Set(list.map((w) => w.client?.name).filter(Boolean) as string[])).sort(),
    [list]
  );
  const serviceTypes = useMemo(
    () =>
      Array.from(
        new Set(list.map((w) => w.service_type || w.project?.service_type).filter(Boolean) as string[])
      ).sort(),
    [list]
  );
  const assignees = useMemo(
    () => Array.from(new Set(list.map((w) => w.assignee).filter(Boolean) as string[])).sort(),
    [list]
  );

  const filtered = useMemo(
    () =>
      list.filter((w) => {
        if (fStatus !== "todos" && w.status !== fStatus) return false;
        if (fClient !== "todos" && w.client?.name !== fClient) return false;
        if (fService !== "todos" && (w.service_type || w.project?.service_type) !== fService) return false;
        if (fAssignee !== "todos" && w.assignee !== fAssignee) return false;
        const q = fSearch.trim().toLowerCase();
        if (q) {
          const hay = `${w.title} ${w.client?.name ?? ""} ${w.address ?? ""} ${w.notes ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [list, fStatus, fClient, fService, fAssignee, fSearch]
  );

  const byDate = useMemo(() => {
    const map = new Map<string, WorkScheduleRow[]>();
    for (const w of filtered) {
      const arr = map.get(w.scheduled_date) ?? [];
      arr.push(w);
      map.set(w.scheduled_date, arr);
    }
    return map;
  }, [filtered]);

  const reminders = useMemo(
    () =>
      filtered
        .map((w) => ({ work: w, reminder: reminderFor(w) }))
        .filter((r) => r.reminder)
        .sort((a, b) => a.work.scheduled_date.localeCompare(b.work.scheduled_date)),
    [filtered]
  );

  const patch = (id: string, p: Record<string, unknown>) => updateWork.mutate({ id, patch: p });

  const removeWork = (id: string) => {
    deleteWork.mutate(id);
    setSelected(null);
  };

  const shift = (dir: number) => {
    if (view === "dia") setCursor((c) => addDays(c, dir));
    else if (view === "semana") setCursor((c) => addDays(c, dir * 7));
    else setCursor((c) => addMonths(c, dir));
  };

  const periodLabel =
    view === "dia"
      ? fmtDayLong(toISODate(cursor))
      : view === "semana"
        ? `${toISODate(startOfWeek(cursor)).split("-").reverse().slice(0, 2).join("/")} a ${toISODate(addDays(startOfWeek(cursor), 6)).split("-").reverse().slice(0, 2).join("/")}`
        : fmtMonthLabel(cursor);

  const filtersActive =
    fStatus !== "todos" || fClient !== "todos" || fService !== "todos" || fAssignee !== "todos" || !!fSearch;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-primary" /> Agenda de Obras
          </h1>
          <p className="text-sm text-muted-foreground">
            Da aprovação do orçamento à conclusão do serviço, em um só lugar.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Nova obra na agenda
        </Button>
      </div>

      {/* Indicadores de tempo */}
      <ScheduleTimeDashboard works={filtered} />

      {/* Lembretes */}
      {reminders.length > 0 && (
        <Card>
          <CardContent className="p-3 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Lembretes</p>
            <div className="flex flex-col gap-1.5">
              {reminders.slice(0, 6).map(({ work, reminder }) => (
                <button
                  key={work.id}
                  onClick={() => setSelected(work)}
                  className="flex flex-wrap items-center gap-2 text-left text-sm hover:bg-muted/50 rounded px-1.5 py-1"
                >
                  <span className={`text-[11px] px-2 py-0.5 rounded font-semibold ${reminder!.className}`}>
                    {reminder!.icon} {reminder!.label}
                  </span>
                  <span className="font-medium">{work.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {work.client?.name ?? "Sem cliente"} · {work.scheduled_date.split("-").reverse().join("/")}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Controles */}
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
          <TabsList>
            <TabsTrigger value="dia">Diária</TabsTrigger>
            <TabsTrigger value="semana">Semanal</TabsTrigger>
            <TabsTrigger value="mes">Mensal</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Período anterior">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>
            Hoje
          </Button>
          <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Próximo período">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <span className="text-sm font-semibold capitalize flex-1 min-w-[160px]">{periodLabel}</span>

        <Button
          variant={filtersActive ? "default" : "outline"}
          size="sm"
          onClick={() => setShowFilters((s) => !s)}
        >
          <Filter className="h-4 w-4 mr-1" /> Filtros
        </Button>
      </div>

      {showFilters && (
        <Card>
          <CardContent className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <Input placeholder="Buscar…" value={fSearch} onChange={(e) => setFSearch(e.target.value)} />
            <FilterSelect value={fStatus} onChange={setFStatus} placeholder="Status">
              {WORK_STATUS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.icon} {s.label}
                </SelectItem>
              ))}
            </FilterSelect>
            <FilterSelect value={fClient} onChange={setFClient} placeholder="Cliente">
              {clients.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </FilterSelect>
            <FilterSelect value={fService} onChange={setFService} placeholder="Tipo de serviço">
              {serviceTypes.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </FilterSelect>
            <div className="flex gap-2">
              <FilterSelect value={fAssignee} onChange={setFAssignee} placeholder="Responsável">
                {assignees.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </FilterSelect>
              {filtersActive && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Limpar filtros"
                  onClick={() => {
                    setFStatus("todos");
                    setFClient("todos");
                    setFService("todos");
                    setFAssignee("todos");
                    setFSearch("");
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <CalendarSkeleton />
      ) : view === "dia" ? (
        <DayView date={toISODate(cursor)} byDate={byDate} onSelect={setSelected} />
      ) : view === "semana" ? (
        <WeekView cursor={cursor} byDate={byDate} onSelect={setSelected} />
      ) : (
        <MonthView cursor={cursor} byDate={byDate} onSelect={setSelected} onPickDay={(d) => { setCursor(parseISODate(d)); setView("dia"); }} />
      )}

      <Fab label="Novo Agendamento" onClick={() => setCreateOpen(true)} />

      <ScheduleWorkDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ScheduleWorkDialog
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        work={editing}
      />
      <WorkDetailDialog
        work={selected}
        onOpenChange={(v) => !v && setSelected(null)}
        onEdit={(w) => {
          setSelected(null);
          setEditing(w);
        }}
        onDelete={removeWork}
        onPatch={patch}
      />
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="flex-1">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todos">{placeholder}: todos</SelectItem>
        {children}
      </SelectContent>
    </Select>
  );
}

function WorkCard({ work, onSelect, compact }: { work: WorkScheduleRow; onSelect: () => void; compact?: boolean }) {
  const meta = workStatusMeta(work.status);
  const prio = priorityMeta(work.priority);
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left rounded-md border border-l-4 ${meta.bar} bg-card hover:bg-muted/50 transition-colors ${compact ? "p-1.5" : "p-3"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`font-semibold truncate ${compact ? "text-[11px]" : "text-sm"}`}>
          {work.client?.name || work.title}
        </p>
        {!compact && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${prio.badge}`}>
            {prio.label}
          </span>
        )}
      </div>
      {compact ? (
        <p className="text-[10px] text-muted-foreground truncate">
          {work.start_time ? work.start_time.slice(0, 5) : ""} {work.title}
        </p>
      ) : (
        <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
          <p className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> {timeRange(work.start_time, work.end_time)}
          </p>
          {(work.address || work.project?.address) && (
            <p className="flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" /> {work.address || work.project?.address}
            </p>
          )}
          {(work.service_type || work.project?.service_type) && (
            <p className="truncate">🔧 {work.service_type || work.project?.service_type}</p>
          )}
          {work.assignee && (
            <p className="flex items-center gap-1 truncate">
              <User className="h-3 w-3" /> {work.assignee}
            </p>
          )}
          <span className={`inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded font-semibold ${meta.badge}`}>
            {meta.icon} {meta.label}
          </span>
        </div>
      )}
    </button>
  );
}

function EmptyDay({ text = "Nenhuma obra" }: { text?: string }) {
  return <p className="text-xs text-muted-foreground py-2">{text}</p>;
}

function DayView({
  date,
  byDate,
  onSelect,
}: {
  date: string;
  byDate: Map<string, WorkScheduleRow[]>;
  onSelect: (w: WorkScheduleRow) => void;
}) {
  const items = byDate.get(date) ?? [];
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="text-sm font-semibold capitalize">{fmtDayLong(date)}</p>
        {items.length === 0 ? (
          <EmptyDay text="Nenhuma obra agendada para este dia." />
        ) : (
          <div className="space-y-2">
            {items.map((w) => (
              <WorkCard key={w.id} work={w} onSelect={() => onSelect(w)} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function WeekView({
  cursor,
  byDate,
  onSelect,
}: {
  cursor: Date;
  byDate: Map<string, WorkScheduleRow[]>;
  onSelect: (w: WorkScheduleRow) => void;
}) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => toISODate(addDays(start, i)));
  const today = todayISO();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
      {days.map((d, i) => (
        <Card key={d} className={d === today ? "border-primary" : ""}>
          <CardContent className="p-2 space-y-2">
            <p className="text-xs font-bold flex items-center justify-between">
              <span>{WEEKDAYS_SHORT[i]}</span>
              <span className={d === today ? "text-primary" : "text-muted-foreground"}>
                {d.split("-").reverse().slice(0, 2).join("/")}
              </span>
            </p>
            {(byDate.get(d) ?? []).length === 0 ? (
              <EmptyDay text="—" />
            ) : (
              (byDate.get(d) ?? []).map((w) => (
                <WorkCard key={w.id} work={w} onSelect={() => onSelect(w)} />
              ))
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function MonthView({
  cursor,
  byDate,
  onSelect,
  onPickDay,
}: {
  cursor: Date;
  byDate: Map<string, WorkScheduleRow[]>;
  onSelect: (w: WorkScheduleRow) => void;
  onPickDay: (d: string) => void;
}) {
  const first = startOfMonth(cursor);
  const last = endOfMonth(cursor);
  const gridStart = startOfWeek(first);
  const totalCells = Math.ceil((last.getDate() + first.getDay()) / 7) * 7;
  const cells = Array.from({ length: totalCells }, (_, i) => addDays(gridStart, i));
  const today = todayISO();

  return (
    <Card>
      <CardContent className="p-2">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS_SHORT.map((d) => (
            <div key={d} className="text-[11px] font-bold text-center text-muted-foreground">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((c) => {
            const iso = toISODate(c);
            const items = byDate.get(iso) ?? [];
            const inMonth = c.getMonth() === cursor.getMonth();
            return (
              <div
                key={iso}
                className={`min-w-0 overflow-hidden min-h-[76px] rounded border p-1 space-y-1 ${inMonth ? "" : "opacity-40"} ${iso === today ? "border-primary" : "border-border"}`}
              >
                <button
                  className="text-[11px] font-semibold hover:underline"
                  onClick={() => onPickDay(iso)}
                >
                  {c.getDate()}
                </button>
                {items.slice(0, 3).map((w) => (
                  <WorkCard key={w.id} work={w} onSelect={() => onSelect(w)} compact />
                ))}
                {items.length > 3 && (
                  <button
                    className="text-[10px] text-primary hover:underline"
                    onClick={() => onPickDay(iso)}
                  >
                    +{items.length - 3} obras
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

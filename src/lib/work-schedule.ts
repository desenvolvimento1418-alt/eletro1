export type WorkStatus =
  | "agendada"
  | "em_andamento"
  | "pausada"
  | "aguardando_material"
  | "concluida"
  | "cancelada";

export type WorkPriority = "baixa" | "media" | "alta" | "urgente";

export const WORK_STATUS: {
  value: WorkStatus;
  label: string;
  icon: string;
  /** classes para badge */
  badge: string;
  /** classes para barra/borda do card */
  bar: string;
  dot: string;
}[] = [
  {
    value: "agendada",
    label: "Agendada",
    icon: "📅",
    badge: "bg-primary/15 text-primary",
    bar: "border-l-primary",
    dot: "bg-primary",
  },
  {
    value: "em_andamento",
    label: "Em andamento",
    icon: "🔧",
    badge: "bg-warning/20 text-warning",
    bar: "border-l-warning",
    dot: "bg-warning",
  },
  {
    value: "pausada",
    label: "Pausada",
    icon: "⏸",
    badge: "bg-muted text-muted-foreground",
    bar: "border-l-muted-foreground",
    dot: "bg-muted-foreground",
  },
  {
    value: "aguardando_material",
    label: "Aguardando material",
    icon: "📦",
    badge: "bg-accent/20 text-accent-foreground",
    bar: "border-l-accent",
    dot: "bg-accent",
  },
  {
    value: "concluida",
    label: "Concluída",
    icon: "✅",
    badge: "bg-success/20 text-success",
    bar: "border-l-success",
    dot: "bg-success",
  },
  {
    value: "cancelada",
    label: "Cancelada",
    icon: "🚫",
    badge: "bg-destructive/15 text-destructive",
    bar: "border-l-destructive",
    dot: "bg-destructive",
  },
];

const STATUS_MAP = new Map(WORK_STATUS.map((s) => [s.value, s]));

export function workStatusMeta(status?: string | null) {
  return (
    STATUS_MAP.get((status ?? "") as WorkStatus) ?? {
      value: "agendada" as WorkStatus,
      label: status ?? "Agendada",
      icon: "•",
      badge: "bg-muted text-muted-foreground",
      bar: "border-l-muted",
      dot: "bg-muted-foreground",
    }
  );
}

export const WORK_PRIORITY: {
  value: WorkPriority;
  label: string;
  badge: string;
}[] = [
  { value: "baixa", label: "Baixa", badge: "bg-muted text-muted-foreground" },
  { value: "media", label: "Média", badge: "bg-primary/15 text-primary" },
  { value: "alta", label: "Alta", badge: "bg-warning/20 text-warning" },
  { value: "urgente", label: "Urgente", badge: "bg-destructive/20 text-destructive" },
];

const PRIORITY_MAP = new Map(WORK_PRIORITY.map((p) => [p.value, p]));

export function priorityMeta(priority?: string | null) {
  return (
    PRIORITY_MAP.get((priority ?? "") as WorkPriority) ?? {
      value: "media" as WorkPriority,
      label: priority ?? "Média",
      badge: "bg-muted text-muted-foreground",
    }
  );
}

/** Status que ainda ocupam a agenda (não finalizados). */
export const OPEN_STATUSES: WorkStatus[] = ["agendada", "em_andamento", "pausada", "aguardando_material"];

/* ------------------------------------------------------------------ */
/* DATAS (sempre trabalhando com "YYYY-MM-DD" local, sem timezone)      */
/* ------------------------------------------------------------------ */

export const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const parseISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export const todayISO = () => toISODate(new Date());

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const addMonths = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return x;
};

/** Domingo da semana da data informada. */
export const startOfWeek = (d: Date) => addDays(d, -d.getDay());

export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const fmtDayLong = (iso: string) =>
  parseISODate(iso).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

export const fmtDayShort = (iso: string) =>
  parseISODate(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export const fmtMonthLabel = (d: Date) =>
  d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export const fmtTime = (t?: string | null) => (t ? t.slice(0, 5) : "");

export const timeRange = (start?: string | null, end?: string | null) => {
  const a = fmtTime(start);
  const b = fmtTime(end);
  if (a && b) return `${a} – ${b}`;
  return a || b || "Sem horário";
};

/* ------------------------------------------------------------------ */
/* LEMBRETES                                                            */
/* ------------------------------------------------------------------ */

export type ScheduleReminder = {
  kind: "hoje" | "amanha" | "atrasada";
  icon: string;
  label: string;
  className: string;
};

export function reminderFor(work: {
  scheduled_date: string;
  status: string;
}): ScheduleReminder | null {
  if (!OPEN_STATUSES.includes(work.status as WorkStatus)) return null;
  const today = todayISO();
  const tomorrow = toISODate(addDays(new Date(), 1));
  if (work.scheduled_date < today) {
    return {
      kind: "atrasada",
      icon: "⚠️",
      label: "Obra atrasada",
      className: "bg-destructive/15 text-destructive",
    };
  }
  if (work.scheduled_date === today) {
    return { kind: "hoje", icon: "🔔", label: "Inicia hoje", className: "bg-warning/20 text-warning" };
  }
  if (work.scheduled_date === tomorrow) {
    return { kind: "amanha", icon: "🗓", label: "Amanhã", className: "bg-primary/15 text-primary" };
  }
  return null;
}

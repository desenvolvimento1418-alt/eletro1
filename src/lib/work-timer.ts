/* ------------------------------------------------------------------ */
/* CRONÔMETRO DE OBRA                                                   */
/* Todos os cálculos derivam dos timestamps salvos no banco,            */
/* então o tempo continua correto mesmo com o app minimizado/fechado.   */
/* ------------------------------------------------------------------ */

export type WorkEventType =
  | "start"
  | "pause"
  | "resume"
  | "finish"
  | "status"
  | "photo"
  | "note";

export type TimerState = "idle" | "running" | "paused" | "finished";

export type WorkTimeEvent = {
  id: string;
  work_id: string;
  event_type: WorkEventType | string;
  reason: string | null;
  note: string | null;
  metadata: unknown;
  occurred_at: string;
};

export const PAUSE_REASONS = [
  "Almoço",
  "Aguardando material",
  "Chuva",
  "Falta de energia",
  "Cliente ausente",
  "Outro",
] as const;

export const EVENT_META: Record<
  string,
  { icon: string; label: string; className: string }
> = {
  start: { icon: "▶", label: "Obra iniciada", className: "bg-success/20 text-success" },
  pause: { icon: "⏸", label: "Pausa", className: "bg-warning/20 text-warning" },
  resume: { icon: "▶", label: "Retorno", className: "bg-primary/15 text-primary" },
  finish: { icon: "⏹", label: "Obra finalizada", className: "bg-primary/15 text-primary" },
  status: { icon: "🔄", label: "Status alterado", className: "bg-muted text-muted-foreground" },
  photo: { icon: "📷", label: "Foto adicionada", className: "bg-accent/20 text-accent-foreground" },
  note: { icon: "📝", label: "Observação", className: "bg-muted text-muted-foreground" },
};

export const eventMeta = (type: string) =>
  EVENT_META[type] ?? { icon: "•", label: type, className: "bg-muted text-muted-foreground" };

/* ------------------------------------------------------------------ */

export type TimerSummary = {
  state: TimerState;
  /** início da obra (primeiro "start") */
  startedAt: string | null;
  finishedAt: string | null;
  /** momento do último evento de troca de estado */
  since: string | null;
  /** tempo líquido de execução (ms) */
  netMs: number;
  /** tempo total de pausas (ms) */
  pausedMs: number;
  /** tempo total decorrido do início ao fim (líquido + pausas) */
  totalMs: number;
  /** motivo da pausa atual */
  currentPauseReason: string | null;
};

const TIMER_EVENTS = new Set(["start", "pause", "resume", "finish"]);

export function computeTimer(events: WorkTimeEvent[], now: number = Date.now()): TimerSummary {
  const timeline = events
    .filter((e) => TIMER_EVENTS.has(e.event_type))
    .slice()
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));

  let state: TimerState = "idle";
  let netMs = 0;
  let pausedMs = 0;
  let startedAt: string | null = null;
  let finishedAt: string | null = null;
  let since: string | null = null;
  let marker = 0;
  let currentPauseReason: string | null = null;

  for (const ev of timeline) {
    const t = new Date(ev.occurred_at).getTime();
    switch (ev.event_type) {
      case "start":
        if (state === "idle" || state === "finished") {
          startedAt = startedAt ?? ev.occurred_at;
          finishedAt = null;
          state = "running";
          marker = t;
          since = ev.occurred_at;
          currentPauseReason = null;
        }
        break;
      case "pause":
        if (state === "running") {
          netMs += Math.max(0, t - marker);
          state = "paused";
          marker = t;
          since = ev.occurred_at;
          currentPauseReason = ev.reason ?? null;
        }
        break;
      case "resume":
        if (state === "paused") {
          pausedMs += Math.max(0, t - marker);
          state = "running";
          marker = t;
          since = ev.occurred_at;
          currentPauseReason = null;
        }
        break;
      case "finish":
        if (state === "running") netMs += Math.max(0, t - marker);
        if (state === "paused") pausedMs += Math.max(0, t - marker);
        if (state !== "idle") {
          state = "finished";
          finishedAt = ev.occurred_at;
          since = ev.occurred_at;
          marker = t;
          currentPauseReason = null;
        }
        break;
    }
  }

  // tempo corrente (obra em andamento ou pausada agora)
  if (state === "running") netMs += Math.max(0, now - marker);
  if (state === "paused") pausedMs += Math.max(0, now - marker);

  return {
    state,
    startedAt,
    finishedAt,
    since,
    netMs,
    pausedMs,
    totalMs: netMs + pausedMs,
    currentPauseReason,
  };
}

/* ------------------------------------------------------------------ */
/* FORMATAÇÃO                                                           */
/* ------------------------------------------------------------------ */

export function fmtDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function fmtHoursShort(ms: number) {
  const hours = ms / 3_600_000;
  if (hours < 1) return `${Math.round(ms / 60_000)} min`;
  return `${hours.toFixed(1).replace(".", ",")} h`;
}

export const fmtClock = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Minutos previstos a partir do horário planejado (HH:MM). */
export function plannedMinutesFrom(start?: string | null, end?: string | null) {
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return null;
  const diff = (eh! * 60 + em!) - (sh! * 60 + sm!);
  return diff > 0 ? diff : null;
}

/** Texto descritivo de um evento para a linha do tempo. */
export function describeEvent(ev: WorkTimeEvent) {
  const meta = eventMeta(ev.event_type);
  if (ev.event_type === "pause" && ev.reason) return `${meta.label} — ${ev.reason}`;
  if (ev.event_type === "status" && ev.note) return `${meta.label}: ${ev.note}`;
  if (ev.note) return `${meta.label} — ${ev.note}`;
  return meta.label;
}

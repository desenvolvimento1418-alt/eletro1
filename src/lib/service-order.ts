/* ------------------------------------------------------------------ */
/* ORDEM DE SERVIÇO (OS)                                                */
/* ------------------------------------------------------------------ */

import type { WorkStatus } from "@/lib/work-schedule";

export type OSStatus =
  | "aberta"
  | "agendada"
  | "em_andamento"
  | "pausada"
  | "aguardando_material"
  | "aguardando_cliente"
  | "concluida"
  | "cancelada";

export const OS_STATUS: { value: OSStatus; label: string; icon: string; badge: string; bar: string }[] = [
  { value: "aberta", label: "Aberta", icon: "🆕", badge: "bg-muted text-muted-foreground", bar: "border-l-muted-foreground" },
  { value: "agendada", label: "Agendada", icon: "📅", badge: "bg-primary/15 text-primary", bar: "border-l-primary" },
  { value: "em_andamento", label: "Em andamento", icon: "🔧", badge: "bg-warning/20 text-warning", bar: "border-l-warning" },
  { value: "pausada", label: "Pausada", icon: "⏸", badge: "bg-muted text-muted-foreground", bar: "border-l-muted-foreground" },
  { value: "aguardando_material", label: "Aguardando material", icon: "📦", badge: "bg-accent/20 text-accent-foreground", bar: "border-l-accent" },
  { value: "aguardando_cliente", label: "Aguardando cliente", icon: "🕐", badge: "bg-accent/20 text-accent-foreground", bar: "border-l-accent" },
  { value: "concluida", label: "Concluída", icon: "✅", badge: "bg-success/20 text-success", bar: "border-l-success" },
  { value: "cancelada", label: "Cancelada", icon: "🚫", badge: "bg-destructive/15 text-destructive", bar: "border-l-destructive" },
];

export const osStatusMeta = (v: string) =>
  OS_STATUS.find((s) => s.value === v) ?? OS_STATUS[0]!;

/** Status da OS derivado do status da obra na agenda / cronômetro. */
export function osStatusFromWork(work: WorkStatus | string): OSStatus {
  switch (work) {
    case "agendada":
      return "agendada";
    case "em_andamento":
      return "em_andamento";
    case "pausada":
      return "pausada";
    case "aguardando_material":
      return "aguardando_material";
    case "concluida":
      return "concluida";
    case "cancelada":
      return "cancelada";
    default:
      return "aberta";
  }
}

export const OS_PRIORITIES = [
  { value: "baixa", label: "Baixa", badge: "bg-muted text-muted-foreground" },
  { value: "media", label: "Média", badge: "bg-primary/15 text-primary" },
  { value: "alta", label: "Alta", badge: "bg-warning/20 text-warning" },
  { value: "urgente", label: "Urgente", badge: "bg-destructive/15 text-destructive" },
] as const;

export const osPriorityMeta = (v: string) =>
  OS_PRIORITIES.find((p) => p.value === v) ?? OS_PRIORITIES[1];

/* --------------------------- Checklist ---------------------------- */

export type OSChecklistState = "executado" | "nao_executado" | "nao_aplica" | "pendente";

export type OSChecklistItem = {
  id: string;
  label: string;
  state: OSChecklistState;
  note?: string | null;
};

export const CHECK_STATES: { value: OSChecklistState; label: string; icon: string; className: string }[] = [
  { value: "pendente", label: "Pendente", icon: "○", className: "bg-muted text-muted-foreground" },
  { value: "executado", label: "Executado", icon: "✔", className: "bg-success/20 text-success" },
  { value: "nao_executado", label: "Não executado", icon: "✖", className: "bg-destructive/15 text-destructive" },
  { value: "nao_aplica", label: "Não se aplica", icon: "—", className: "bg-muted text-muted-foreground" },
];

export const checkStateMeta = (v: string) =>
  CHECK_STATES.find((s) => s.value === v) ?? CHECK_STATES[0]!;

export function parseChecklist(value: unknown): OSChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x, i) => ({
      id: String(x['id'] ?? `chk-${i}`),
      label: String(x['label'] ?? ""),
      state: (String(x['state'] ?? "pendente") as OSChecklistState),
      note: (x['note'] as string | null) ?? null,
    }))
    .filter((x) => x.label.trim().length > 0);
}

/** Converte o checklist do projeto (jsonb objeto) em itens de execução da OS. */
export function checklistFromProject(projectChecklist: unknown): OSChecklistItem[] {
  if (!projectChecklist || typeof projectChecklist !== "object") return [];
  const entries = Object.entries(projectChecklist as Record<string, unknown>);
  return entries
    .filter(([, v]) => typeof v === "boolean" || typeof v === "string")
    .map(([k, v], i) => ({
      id: `proj-${i}-${k}`,
      label: humanizeKey(k),
      state: (v === true ? "executado" : "pendente") as OSChecklistState,
      note: typeof v === "string" && v ? v : null,
    }));
}

function humanizeKey(k: string) {
  return k
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/* ------------------------- Linha do tempo -------------------------- */

export const OS_EVENT_META: Record<string, { icon: string; label: string; className: string }> = {
  created: { icon: "🆕", label: "OS criada", className: "bg-primary/15 text-primary" },
  scheduled: { icon: "📅", label: "Obra agendada", className: "bg-primary/15 text-primary" },
  started: { icon: "▶", label: "Obra iniciada", className: "bg-success/20 text-success" },
  paused: { icon: "⏸", label: "Pausa", className: "bg-warning/20 text-warning" },
  resumed: { icon: "▶", label: "Retorno", className: "bg-primary/15 text-primary" },
  photo: { icon: "📷", label: "Foto adicionada", className: "bg-accent/20 text-accent-foreground" },
  note: { icon: "📝", label: "Observação registrada", className: "bg-muted text-muted-foreground" },
  status: { icon: "🔄", label: "Status alterado", className: "bg-muted text-muted-foreground" },
  finished: { icon: "✅", label: "Obra concluída", className: "bg-success/20 text-success" },
  signed_client: { icon: "✍", label: "Cliente assinou", className: "bg-success/20 text-success" },
  signed_worker: { icon: "✍", label: "Responsável assinou", className: "bg-success/20 text-success" },
};

export const osEventMeta = (t: string) =>
  OS_EVENT_META[t] ?? { icon: "•", label: t, className: "bg-muted text-muted-foreground" };

/** Mapeia eventos do cronômetro (work_time_events) para eventos da OS. */
export function osEventTypeFromTimer(t: string): string {
  switch (t) {
    case "start":
      return "started";
    case "pause":
      return "paused";
    case "resume":
      return "resumed";
    case "finish":
      return "finished";
    default:
      return t;
  }
}

import { parseChecklist, type OSChecklistItem } from "@/lib/service-order";

/* --------------------------- Ocorrências --------------------------- */

export const OCCURRENCE_KINDS = [
  { value: "alteracao_cliente", label: "Cliente solicitou alteração", emoji: "🔄", className: "bg-primary/15 text-primary" },
  { value: "material_indisponivel", label: "Material indisponível", emoji: "📦", className: "bg-warning/20 text-warning" },
  { value: "servico_adicional", label: "Serviço adicional", emoji: "➕", className: "bg-accent/20 text-accent-foreground" },
  { value: "aguardando_fornecedor", label: "Aguardando fornecedor", emoji: "🚚", className: "bg-muted text-muted-foreground" },
  { value: "problema_tecnico", label: "Problema técnico", emoji: "⚠️", className: "bg-destructive/15 text-destructive" },
  { value: "geral", label: "Registro geral", emoji: "📝", className: "bg-muted text-muted-foreground" },
] as const;

export const occurrenceMeta = (v?: string | null) =>
  OCCURRENCE_KINDS.find((k) => k.value === v) ?? OCCURRENCE_KINDS[5];

/* --------------------------- Financeiro ---------------------------- */

export const PAYMENT_METHODS = [
  { value: "pix", label: "PIX" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "cartao_credito", label: "Cartão de crédito" },
  { value: "cartao_debito", label: "Cartão de débito" },
  { value: "transferencia", label: "Transferência" },
  { value: "boleto", label: "Boleto" },
  { value: "cheque", label: "Cheque" },
] as const;

export const paymentMethodLabel = (v?: string | null) =>
  PAYMENT_METHODS.find((m) => m.value === v)?.label ?? "Outro";

export type FinanceSummary = {
  contracted: number;
  received: number;
  pending: number;
  percent: number;
};

export function computeFinance(contracted: number, payments: { amount: number }[]): FinanceSummary {
  const received = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pending = Math.max(0, contracted - received);
  return {
    contracted,
    received,
    pending,
    percent: contracted > 0 ? Math.min(100, Math.round((received / contracted) * 100)) : 0,
  };
}

/* ---------------------------- Progresso ---------------------------- */

export type ProgressSummary = {
  percent: number;
  checklistDone: number;
  checklistTotal: number;
  servicesDone: number;
  servicesTotal: number;
  nextActivity: string | null;
};

export function computeProgress(args: {
  checklist: unknown;
  services: { id: string; description: string }[];
  completedServiceIds: string[];
  status?: string | null;
}): ProgressSummary {
  const checklist: OSChecklistItem[] = parseChecklist(args.checklist);
  const closed = checklist.filter((c) => c.state === "executado" || c.state === "nao_aplica").length;
  const servicesDone = args.services.filter((s) => args.completedServiceIds.includes(s.id)).length;

  const total = checklist.length + args.services.length;
  const done = closed + servicesDone;
  let percent = total > 0 ? Math.round((done / total) * 100) : 0;
  if (args.status === "concluida") percent = 100;
  if (total === 0 && args.status === "em_andamento") percent = 50;

  const nextChecklist = checklist.find((c) => c.state === "pendente" || c.state === "nao_executado");
  const nextService = args.services.find((s) => !args.completedServiceIds.includes(s.id));

  return {
    percent,
    checklistDone: closed,
    checklistTotal: checklist.length,
    servicesDone,
    servicesTotal: args.services.length,
    nextActivity: nextChecklist?.label ?? nextService?.description ?? null,
  };
}

/* --------------------------- Linha do tempo ------------------------- */

export type HubTimelineEntry = {
  id: string;
  at: string;
  icon: string;
  title: string;
  detail?: string | null;
  className: string;
};

export function buildHubTimeline(sources: {
  timerEvents: { id: string; event_type: string; reason: string | null; note: string | null; occurred_at: string }[];
  osEvents: { id: string; event_type: string; description: string | null; occurred_at: string }[];
  occurrences: { id: string; kind: string; description: string; responsible: string | null; occurred_at: string }[];
  payments: { id: string; amount: number; method: string; paid_at: string; created_at: string }[];
  photos: { id: string; caption: string | null; category: string; created_at: string }[];
}): HubTimelineEntry[] {
  const timerLabels: Record<string, { icon: string; title: string; className: string }> = {
    start: { icon: "▶", title: "Obra iniciada", className: "bg-success/20 text-success" },
    pause: { icon: "⏸", title: "Pausa", className: "bg-warning/20 text-warning" },
    resume: { icon: "▶", title: "Retorno", className: "bg-primary/15 text-primary" },
    finish: { icon: "⏹", title: "Obra concluída", className: "bg-success/20 text-success" },
    note: { icon: "📝", title: "Observação", className: "bg-muted text-muted-foreground" },
    photo: { icon: "📷", title: "Foto registrada", className: "bg-accent/20 text-accent-foreground" },
    status: { icon: "🔄", title: "Status alterado", className: "bg-muted text-muted-foreground" },
  };

  const entries: HubTimelineEntry[] = [
    ...sources.timerEvents.map((e) => {
      const meta = timerLabels[e.event_type] ?? {
        icon: "•",
        title: e.event_type,
        className: "bg-muted text-muted-foreground",
      };
      return {
        id: `timer-${e.id}`,
        at: e.occurred_at,
        icon: meta.icon,
        title: meta.title,
        detail: e.reason || e.note,
        className: meta.className,
      };
    }),
    ...sources.osEvents.map((e) => ({
      id: `os-${e.id}`,
      at: e.occurred_at,
      icon: "📋",
      title: "Ordem de serviço",
      detail: e.description,
      className: "bg-primary/15 text-primary",
    })),
    ...sources.occurrences.map((o) => ({
      id: `occ-${o.id}`,
      at: o.occurred_at,
      icon: occurrenceMeta(o.kind).emoji,
      title: occurrenceMeta(o.kind).label,
      detail: [o.description, o.responsible ? `— ${o.responsible}` : null].filter(Boolean).join(" "),
      className: occurrenceMeta(o.kind).className,
    })),
    ...sources.payments.map((p) => ({
      id: `pay-${p.id}`,
      at: p.created_at || `${p.paid_at}T12:00:00Z`,
      icon: "💰",
      title: "Pagamento recebido",
      detail: `${paymentMethodLabel(p.method)}`,
      className: "bg-success/20 text-success",
    })),
    ...sources.photos.map((p) => ({
      id: `photo-${p.id}`,
      at: p.created_at,
      icon: "📷",
      title: "Foto adicionada",
      detail: p.caption,
      className: "bg-accent/20 text-accent-foreground",
    })),
  ];

  return entries.sort((a, b) => b.at.localeCompare(a.at));
}

/** hh:mm de um timestamp ISO. */
export const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/* ------------ Encerramento da obra: identificação única ------------ */

/** Marca única usada para vincular registros gerados pelo encerramento a uma obra. */
export const CLOSURE_TAG = "#encerramento";
export const CLOSURE_PAYMENT_NOTE = "Recebimento no encerramento da obra";

/** Localiza o pagamento gerado pelo encerramento (se já existir). */
export function findClosurePayment<T extends { notes?: string | null }>(payments: T[] | undefined): T | null {
  return (payments ?? []).find((p) => String(p?.notes ?? "").includes(CLOSURE_TAG)) ?? null;
}

/** Remove a marca interna do encerramento antes de exibir textos ao usuário. */
export const stripClosureTag = (text?: string | null) =>
  String(text ?? "").replace(new RegExp(`\\s*${CLOSURE_TAG}\\S*`, "g"), "").trim();

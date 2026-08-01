import type { OSChecklistItem } from "@/lib/service-order";
import {
  buildFinalReportHTML,
  buildPhotoReportHTML,
  buildWarrantyHTML,
  type HubDocContext,
} from "@/lib/work-hub-pdf";

/* ------------------- Conferência dos serviços ------------------- */

export type ServiceResultState = "concluido" | "parcial" | "nao_executado";

export const SERVICE_RESULT_STATES: {
  value: ServiceResultState;
  label: string;
  icon: string;
  className: string;
  requiresReason: boolean;
}[] = [
  { value: "concluido", label: "Concluído", icon: "✔", className: "bg-success/20 text-success", requiresReason: false },
  { value: "parcial", label: "Parcialmente concluído", icon: "⚠", className: "bg-warning/20 text-warning", requiresReason: true },
  { value: "nao_executado", label: "Não executado", icon: "✖", className: "bg-destructive/15 text-destructive", requiresReason: true },
];

export const serviceResultMeta = (v: string) =>
  SERVICE_RESULT_STATES.find((s) => s.value === v) ?? SERVICE_RESULT_STATES[0]!;

export type ServiceResult = { state: ServiceResultState; reason: string };

/* ---------------------- Checklist final ------------------------- */

export const FINAL_CHECKLIST_BASE = [
  "DR testado",
  "DPS instalado",
  "Aterramento conferido",
  "Polaridade conferida",
  "Funcionamento dos circuitos",
  "Identificação do quadro",
  "Limpeza da área",
];

/** Etapas extras sugeridas conforme o tipo de serviço da obra. */
export const FINAL_CHECKLIST_EXTRAS: Record<string, string[]> = {
  instalacao: ["Fixação de tomadas e interruptores", "Teste de iluminação", "Conferência de disjuntores"],
  manutencao: ["Reaperto de conexões", "Medição de corrente", "Substituições registradas"],
  reforma: ["Fechamento de rasgos", "Conferência de eletrodutos", "Teste geral pós-reforma"],
  automacao: ["Pareamento dos dispositivos", "Teste de comandos", "Treinamento do cliente"],
  spda: ["Continuidade das descidas", "Medição de resistência de aterramento", "Inspeção de captores"],
};

export function suggestedFinalChecklist(serviceType?: string | null): string[] {
  const key = String(serviceType ?? "").toLowerCase();
  const extras = Object.entries(FINAL_CHECKLIST_EXTRAS).find(([k]) => key.includes(k))?.[1] ?? [];
  return [...FINAL_CHECKLIST_BASE, ...extras];
}

/** Mescla o checklist já existente na OS com as etapas padrão de encerramento. */
export function mergeFinalChecklist(existing: OSChecklistItem[], suggested: string[]): OSChecklistItem[] {
  const norm = (s: string) => s.trim().toLowerCase();
  const have = new Set(existing.map((i) => norm(i.label)));
  const added = suggested
    .filter((label) => !have.has(norm(label)))
    .map((label, i) => ({
      id: `fim-${i}-${norm(label).replace(/[^a-z0-9]+/g, "-")}`,
      label,
      state: "pendente" as const,
      note: null,
    }));
  return [...existing, ...added];
}

/* ------------------------- Garantia ----------------------------- */

export function warrantyRange(months: number, startISO?: string | null) {
  const start = startISO ? new Date(startISO) : new Date();
  const end = new Date(start);
  end.setMonth(end.getMonth() + (Number(months) || 0));
  return { start: start.toISOString(), end: end.toISOString() };
}

/* -------------------- PDF consolidado da obra -------------------- */

/** Junta relatório final, relatório fotográfico e termo de garantia num único PDF. */
export function buildConsolidatedHTML(ctx: HubDocContext): string {
  const page = (html: string, last = false) =>
    `<div style="${last ? "" : "page-break-after: always;"}">${html}</div>`;
  return `${page(buildFinalReportHTML(ctx))}${page(buildPhotoReportHTML(ctx))}${page(buildWarrantyHTML(ctx), true)}`;
}

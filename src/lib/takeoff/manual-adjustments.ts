import { SupplyResponsibility, TakeoffItem } from "./takeoff-types";

/**
 * Ajustes manuais do usuário sobre o levantamento automático.
 * O cálculo automático continua gerando a sugestão inicial; estes ajustes
 * são aplicados por cima, dando ao eletricista a decisão final.
 */

export type ManualItemKind = "material" | "service";

export interface ManualItem {
  id: string;
  kind: ManualItemKind;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  category?: string;
  supplied_by?: SupplyResponsibility;
  /** Observação livre do usuário sobre o item. */
  notes?: string;
  /** Informações adicionais vindas do cadastro (descrição do catálogo). */
  details?: string;
  /** Id do item do catálogo do sistema quando selecionado da lista. */
  catalogId?: string;
}


export interface ManualOverride {
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  description?: string;
  supplied_by?: SupplyResponsibility;
  removed?: boolean;
}

export interface ManualHistoryEvent {
  id: string;
  at: string;
  action: "added" | "edited" | "removed" | "restored";
  kind: ManualItemKind;
  description: string;
  detail?: string;
}

export interface ManualAdjustments {
  added: ManualItem[];
  overrides: Record<string, ManualOverride>;
  history: ManualHistoryEvent[];
}

export const EMPTY_MANUAL: ManualAdjustments = {
  added: [],
  overrides: {},
  history: [],
};

export const MANUAL_ACTION_LABELS: Record<ManualHistoryEvent["action"], string> = {
  added: "Adicionado manualmente",
  edited: "Alterado manualmente",
  removed: "Removido manualmente",
  restored: "Restaurado",
};

function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`;
}

export function makeManualItem(kind: ManualItemKind): ManualItem {
  return {
    id: newId("man"),
    kind,
    description: "",
    unit: kind === "service" ? "serv" : "un",
    quantity: 1,
    unitPrice: 0,
    category: kind === "service" ? "Mão de obra" : "Diversos",
    supplied_by: "electrician",
  };
}

export function makeHistoryEvent(
  action: ManualHistoryEvent["action"],
  kind: ManualItemKind,
  description: string,
  detail?: string
): ManualHistoryEvent {
  return {
    id: newId("hist"),
    at: new Date().toISOString(),
    action,
    kind,
    description,
    detail,
  };
}

/** Limita o histórico para não crescer indefinidamente no JSON do projeto. */
export function pushHistory(
  manual: ManualAdjustments,
  event: ManualHistoryEvent
): ManualHistoryEvent[] {
  return [event, ...(manual.history ?? [])].slice(0, 100);
}

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function sanitizeManualAdjustments(raw: any): ManualAdjustments {
  if (!raw || typeof raw !== "object") return { ...EMPTY_MANUAL };

  const added: ManualItem[] = Array.isArray(raw.added)
    ? raw.added
        .filter((i: any) => i && typeof i === "object")
        .map((i: any) => ({
          id: typeof i.id === "string" && i.id ? i.id : newId("man"),
          kind: i.kind === "service" ? "service" : "material",
          description: String(i.description ?? "").trim(),
          unit: String(i.unit ?? "un"),
          quantity: Math.max(0, num(i.quantity, 1)),
          unitPrice: Math.max(0, num(i.unitPrice, 0)),
          category: typeof i.category === "string" ? i.category : undefined,
          supplied_by: i.supplied_by === "client" ? "client" : "electrician",
          notes: typeof i.notes === "string" ? i.notes : undefined,
          details: typeof i.details === "string" ? i.details : undefined,
          catalogId: typeof i.catalogId === "string" ? i.catalogId : undefined,

        }))
        .filter((i: ManualItem) => i.description.length > 0)
    : [];

  const overrides: Record<string, ManualOverride> = {};
  if (raw.overrides && typeof raw.overrides === "object") {
    Object.entries(raw.overrides).forEach(([key, v]: [string, any]) => {
      if (!v || typeof v !== "object") return;
      const o: ManualOverride = {};
      if (v.quantity !== undefined) o.quantity = Math.max(0, num(v.quantity, 0));
      if (v.unit !== undefined) o.unit = String(v.unit);
      if (v.unitPrice !== undefined) o.unitPrice = Math.max(0, num(v.unitPrice, 0));
      if (v.description !== undefined) o.description = String(v.description);
      if (v.supplied_by === "client" || v.supplied_by === "electrician")
        o.supplied_by = v.supplied_by;
      if (v.removed) o.removed = true;
      overrides[key] = o;
    });
  }

  const history: ManualHistoryEvent[] = Array.isArray(raw.history)
    ? raw.history
        .filter((h: any) => h && typeof h === "object" && h.action)
        .map((h: any) => ({
          id: typeof h.id === "string" && h.id ? h.id : newId("hist"),
          at: typeof h.at === "string" ? h.at : new Date().toISOString(),
          action: h.action,
          kind: h.kind === "service" ? "service" : "material",
          description: String(h.description ?? ""),
          detail: typeof h.detail === "string" ? h.detail : undefined,
        }))
        .slice(0, 100)
    : [];

  return { added, overrides, history };
}

/** Chave estável de um item automático (usada nos overrides). */
export function itemKey(item: Pick<TakeoffItem, "kind" | "description">): string {
  return `${item.kind}::${item.description}`;
}

/**
 * Aplica remoções/edições sobre os itens automáticos e acrescenta os itens
 * adicionados manualmente. Marca a origem de cada item para o histórico.
 */
export function applyManualAdjustments(
  items: TakeoffItem[],
  manual?: ManualAdjustments | null
): TakeoffItem[] {
  const m = sanitizeManualAdjustments(manual);

  const adjusted: TakeoffItem[] = [];

  items.forEach((item) => {
    const ov = m.overrides[itemKey(item)];
    if (!ov) {
      adjusted.push({ ...item, origin: "auto" });
      return;
    }
    if (ov.removed) return;

    const quantity = ov.quantity ?? item.quantity;
    const unitPrice = ov.unitPrice ?? item.unitPrice;
    adjusted.push({
      ...item,
      origin: "auto",
      edited: true,
      description: ov.description ?? item.description,
      unit: ov.unit ?? item.unit,
      supplied_by: ov.supplied_by ?? item.supplied_by,
      quantity,
      unitPrice,
      totalPrice: Math.round(quantity * unitPrice * 100) / 100,
      calculationMemory: `${item.calculationMemory} · ajustado manualmente`,
    });
  });

  m.added.forEach((entry) => {
    adjusted.push({
      kind: entry.kind,
      description: entry.description,
      unit: entry.unit,
      quantity: entry.quantity,
      unitPrice: entry.unitPrice,
      totalPrice: Math.round(entry.quantity * entry.unitPrice * 100) / 100,
      category: entry.category || (entry.kind === "service" ? "Mão de obra" : "Diversos"),
      calculationMemory: [
        entry.catalogId
          ? "Serviço do cadastro adicionado manualmente"
          : "Item incluído manualmente pelo usuário",
        entry.details?.trim() || null,
        entry.notes?.trim() ? `Obs.: ${entry.notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join(" · "),

      supplied_by: entry.kind === "service" ? "electrician" : entry.supplied_by ?? "electrician",
      origin: "manual",
      manualId: entry.id,
    });
  });

  return adjusted;
}

export type SupplyMode = "electrician" | "client" | "mixed";

export function normalizeSupplyMode(raw: any): SupplyMode {
  const v = String(raw ?? "electrician");
  if (v === "client" || v === "client_materials" || v === "labor_only") return "client";
  if (v === "mixed") return "mixed";
  return "electrician";
}

export const SUPPLY_MODE_LABELS: Record<SupplyMode, string> = {
  electrician: "Materiais fornecidos pelo eletricista",
  client: "Materiais fornecidos pelo cliente",
  mixed: "Fornecimento misto (item a item)",
};

/** Whether a given item is billed (its total counts toward the budget). */
export function isItemBilled(item: { item_kind: string; supplied_by?: string | null }, mode: SupplyMode) {
  if (item.item_kind !== "material") return true;
  if (mode === "electrician") return true;
  if (mode === "client") return false;
  return (item.supplied_by ?? "electrician") === "electrician";
}

export interface DynamicScopeResult {
  scopeNarrative: string;
  electricianItems: { description: string; quantity: number; unit: string; total: number }[];
  clientItems: { description: string; quantity: number; unit: string }[];
  mode: SupplyMode;
}

/**
 * Gera dinamicamente o texto de escopo e a divisão de responsabilidades
 * com base na lista real de itens e no modo de fornecimento.
 */
export function generateDynamicScope(items: any[], modeOverride?: SupplyMode): DynamicScopeResult {
  const materials = items.filter((it) => it.item_kind === "material" || it.kind === "material");

  let electricianCount = 0;
  let clientCount = 0;

  const electricianItems: { description: string; quantity: number; unit: string; total: number }[] = [];
  const clientItems: { description: string; quantity: number; unit: string }[] = [];

  materials.forEach((m) => {
    const isClient = m.supplied_by === "client" || modeOverride === "client";
    const desc = m.description || m.name || "Material";
    const qty = Number(m.quantity || 1);
    const unit = m.unit || "un";
    const total = Number(m.total || m.totalPrice || 0);

    if (isClient) {
      clientCount++;
      clientItems.push({ description: desc, quantity: qty, unit });
    } else {
      electricianCount++;
      electricianItems.push({ description: desc, quantity: qty, unit, total });
    }
  });

  let mode: SupplyMode = modeOverride || "electrician";
  if (!modeOverride) {
    if (clientCount > 0 && electricianCount === 0) mode = "client";
    else if (clientCount > 0 && electricianCount > 0) mode = "mixed";
    else mode = "electrician";
  }

  let scopeNarrative = "Execução dos serviços de instalação elétrica conforme levantamento e especificações definidas no projeto.\n\n";

  if (mode === "electrician") {
    scopeNarrative +=
      "O orçamento contempla a mão de obra e o fornecimento integral dos materiais necessários para a execução dos serviços, conforme quantitativos e especificações apresentados.";
  } else if (mode === "client") {
    scopeNarrative +=
      "O orçamento contempla exclusivamente a mão de obra e os serviços descritos.\n" +
      "Os materiais necessários deverão ser fornecidos pelo contratante, conforme lista e quantitativos apresentados no projeto.\n" +
      "Os valores dos materiais não estão incluídos no valor total deste orçamento.";
  } else {
    scopeNarrative +=
      "O orçamento contempla a mão de obra e os materiais especificados como de fornecimento do profissional.\n" +
      "Os materiais classificados como fornecimento do cliente não estão incluídos no valor total do orçamento e deverão ser providenciados pelo contratante conforme lista técnica.";
  }

  return {
    scopeNarrative,
    electricianItems,
    clientItems,
    mode,
  };
}
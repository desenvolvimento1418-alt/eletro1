import { TakeoffItem, SupplyResponsibility } from "./takeoff-types";
import { ServiceEntry, serviceEntryLabel } from "./service-entries";
import { EquipmentNeed } from "./service-spec-types";

function findPrice(catalog: any[], keywords: string[], fallback: number): number {
  const hit = (catalog || []).find((c) =>
    keywords.some((k) => String(c?.name ?? "").toLowerCase().includes(k))
  );
  const price = hit ? Number(hit.price) : NaN;
  return Number.isFinite(price) && price > 0 ? price : fallback;
}

function findRef(catalog: any[], keywords: string[]): string | undefined {
  const hit = (catalog || []).find((c) =>
    keywords.some((k) => String(c?.name ?? "").toLowerCase().includes(k))
  );
  return hit?.id;
}

const NEED_MATERIALS: Record<
  EquipmentNeed,
  { description: string; unit: string; qty: number; price: number; keywords: string[]; category: string }
> = {
  disjuntor: {
    description: "Disjuntor DIN para o circuito do serviço",
    unit: "un",
    qty: 1,
    price: 32,
    keywords: ["disjuntor"],
    category: "Proteções",
  },
  fiacao: {
    description: "Cabo flexível 2,5 mm² para passagem de nova fiação",
    unit: "m",
    qty: 15,
    price: 4.5,
    keywords: ["cabo flex", "cabo 2,5", "cabo 2.5"],
    category: "Condutores",
  },
  circuito: {
    description: "Eletroduto e acessórios para novo circuito",
    unit: "vb",
    qty: 1,
    price: 45,
    keywords: ["eletroduto"],
    category: "Infraestrutura",
  },
  tomada: {
    description: "Conjunto de tomada com caixa e espelho",
    unit: "cj",
    qty: 1,
    price: 28,
    keywords: ["tomada"],
    category: "Acabamentos",
  },
  adequarQuadro: {
    description: "Acessórios para adequação do quadro elétrico",
    unit: "vb",
    qty: 1,
    price: 120,
    keywords: ["quadro"],
    category: "Quadro Elétrico",
  },
};

/**
 * Gera mão de obra e materiais específicos de UM serviço do levantamento.
 * Usado para todos os serviços adicionais (além do serviço principal, que
 * continua conduzindo o cálculo global de circuitos/pontos).
 */
export function calculateServiceEntryTakeoff(
  entry: ServiceEntry,
  catalogServices: any[] = [],
  catalogMaterials: any[] = [],
  getItemSupply: (key: string) => SupplyResponsibility = () => "electrician",
  repetitions?: number
): TakeoffItem[] {
  const qty = Math.max(1, Number(repetitions ?? entry.quantity) || 1);
  const items: TakeoffItem[] = [];
  const label = serviceEntryLabel(entry);
  const spec = entry.spec ?? {};

  const pushService = (description: string, unitPrice: number, memory: string, unit = "un") => {
    items.push({
      kind: "service",
      ref_id: findRef(catalogServices, [description.toLowerCase().slice(0, 12)]),
      description,
      unit,
      quantity: qty,
      unitPrice,
      totalPrice: qty * unitPrice,
      category: "Mão de Obra",
      calculationMemory: memory,
      supplied_by: "electrician",
    });
  };

  const pushMaterial = (
    description: string,
    unit: string,
    unitQty: number,
    unitPrice: number,
    category: string
  ) => {
    const totalQty = Number((unitQty * qty).toFixed(2));
    items.push({
      kind: "material",
      description,
      unit,
      quantity: totalQty,
      unitPrice,
      totalPrice: Number((totalQty * unitPrice).toFixed(2)),
      category,
      calculationMemory: `Necessário para o serviço "${label}" (${qty}x)`,
      supplied_by: getItemSupply(description),
    });
  };

  switch (entry.serviceType) {
    case "instalacao_equipamentos": {
      const s = spec.equipmentInstall ?? {};
      const needs = s.needs ?? [];
      const simpleSwap = s.mode === "substituicao" && needs.length === 0;
      const complex = needs.includes("circuito") || needs.includes("fiacao");

      if (simpleSwap) {
        pushService(label, findPrice(catalogServices, ["substitui", "troca"], 90), "Troca simples — sem passagem de cabo ou novo circuito");
        pushMaterial("Conector/fita isolante para conexão do equipamento", "vb", 1, 8, "Consumíveis");
      } else {
        pushService(
          complex ? `${label} com novo circuito` : label,
          complex ? 220 : 140,
          needs.length > 0 ? `Inclui: ${needs.join(", ")}` : "Instalação padrão do equipamento"
        );
      }

      needs.forEach((n) => {
        const m = NEED_MATERIALS[n];
        if (!m) return;
        pushMaterial(m.description, m.unit, m.qty, findPrice(catalogMaterials, m.keywords, m.price), m.category);
      });
      break;
    }

    case "manutencao": {
      pushService(label, findPrice(catalogServices, ["manuten", "diagn"], 180), "Diagnóstico e reparo pontual", "vb");
      pushMaterial("Materiais de reparo (conectores, fita, terminais)", "vb", 1, 18, "Consumíveis");
      break;
    }

    case "troca_quadro": {
      const feats = spec.panelSwap?.features ?? [];
      pushService(label, findPrice(catalogServices, ["quadro", "qdf"], 350), feats.length ? `Inclui: ${feats.join(", ")}` : "Troca do quadro elétrico", "vb");
      pushMaterial("Quadro de distribuição e acessórios", "un", 1, findPrice(catalogMaterials, ["quadro"], 180), "Quadro Elétrico");
      break;
    }

    case "adequacao_nbr": {
      pushService(label, findPrice(catalogServices, ["adequa"], 280), "Adequação conforme NBR 5410", "vb");
      break;
    }

    case "reforma": {
      const needs = spec.reform?.needs ?? [];
      pushService(
        label,
        spec.reform?.scope === "completa" ? 420 : 260,
        needs.length ? `Inclui: ${needs.join(", ")}` : "Serviço de reforma elétrica",
        "vb"
      );
      break;
    }

    default: {
      pushService(label, findPrice(catalogServices, ["instala"], 200), "Serviço adicional do levantamento", "vb");
      break;
    }
  }

  return items;
}

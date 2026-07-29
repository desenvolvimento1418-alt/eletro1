import { Circuit } from "@/lib/circuit-calculator";
import { getOutletModuleMultiplier } from "@/lib/format";
import {
  TakeoffItem,
  SupplyResponsibility,
  ChecklistInput,
  ServiceType,
} from "./takeoff-types";

export function calculateFinishesTakeoff(
  circuits: Circuit[],
  validPoints: any[],
  catalogMaterials: any[],
  getItemSupply: (desc: string) => SupplyResponsibility,
  checklist: ChecklistInput = {},
  serviceType: ServiceType = "instalacao_nova"
): {
  items: TakeoffItem[];
  totalOutletSets: number;
  totalOutletModules: number;
  totalPointsCount: number;
} {
  const spec = checklist.serviceSpec ?? {};

  // Substituição pura de equipamento / manutenção pontual: não gerar acabamentos genéricos
  // (tomadas, caixas, QDF) que não têm relação com o serviço executado.
  const equipSubstOnly =
    serviceType === "instalacao_equipamentos" &&
    spec.equipmentInstall?.mode === "substituicao" &&
    !(spec.equipmentInstall?.needs ?? []).some((n) =>
      ["circuito", "fiacao", "tomada", "adequarQuadro"].includes(n)
    );
  const maintenanceOnly = serviceType === "manutencao";
  const skipFinishes = equipSubstOnly || maintenanceOnly;

  // QDF novo só quando o serviço realmente reconstrói/substitui o quadro
  const reformAsksBoard =
    serviceType === "reforma" && (spec.reform?.needs ?? []).includes("adequarQuadro");
  const equipAsksBoard =
    serviceType === "instalacao_equipamentos" &&
    (spec.equipmentInstall?.needs ?? []).includes("adequarQuadro");
  const rebuildBoard =
    serviceType === "instalacao_nova" ||
    serviceType === "troca_quadro" ||
    serviceType === "adequacao_nbr" ||
    reformAsksBoard ||
    equipAsksBoard ||
    checklist.boardAdequate === "nao";

  if (skipFinishes) {
    return {
      items: [],
      totalOutletSets: 0,
      totalOutletModules: 0,
      totalPointsCount: validPoints.reduce((s, x) => s + Number(x.quantity || 1), 0),
    };
  }

  const items: TakeoffItem[] = [];
  let totalOutletSets = 0;
  let totalOutletModules = 0;

  const outletTypeCounts: Record<string, number> = {
    tug: 0,
    tomada_dupla: 0,
    tomada_tripla: 0,
    tomada_quadrupla: 0,
  };

  validPoints.forEach((pt) => {
    const q = Number(pt.quantity || 1);
    const type = pt.point_type;

    if (["tug", "tomada_simples", "tomada_dupla", "tomada_tripla", "tomada_quadrupla"].includes(type)) {
      const key = type === "tomada_simples" ? "tug" : type;
      outletTypeCounts[key] = (outletTypeCounts[key] || 0) + q;

      const mult = getOutletModuleMultiplier(type);
      totalOutletSets += q;
      totalOutletModules += q * mult;
    }
  });

  // Conjuntos de tomadas
  if (outletTypeCounts.tug > 0) {
    const desc = "Conjunto Tomada Simples 10A/20A com Espelho 4x2";
    const cat = catalogMaterials.find((m) => m.name.toLowerCase().includes("tomada simples"));
    const price = cat ? Number(cat.price) : 12.5;
    items.push({
      kind: "material",
      ref_id: cat?.id,
      description: desc,
      unit: "un",
      quantity: outletTypeCounts.tug,
      unitPrice: price,
      totalPrice: outletTypeCounts.tug * price,
      category: "Acabamento",
      calculationMemory: `${outletTypeCounts.tug} conjunto(s) de tomada simples (1 módulo cada)`,
      supplied_by: getItemSupply(desc),
    });
  }

  if (outletTypeCounts.tomada_dupla > 0) {
    const desc = "Conjunto Tomada Dupla 10A/20A com Espelho 4x2";
    const cat = catalogMaterials.find((m) => m.name.toLowerCase().includes("tomada dupla"));
    const price = cat ? Number(cat.price) : 22.0;
    items.push({
      kind: "material",
      ref_id: cat?.id,
      description: desc,
      unit: "un",
      quantity: outletTypeCounts.tomada_dupla,
      unitPrice: price,
      totalPrice: outletTypeCounts.tomada_dupla * price,
      category: "Acabamento",
      calculationMemory: `${outletTypeCounts.tomada_dupla} conjunto(s) de tomada dupla (${outletTypeCounts.tomada_dupla * 2} módulos)`,
      supplied_by: getItemSupply(desc),
    });
  }

  if (outletTypeCounts.tomada_tripla > 0) {
    const desc = "Conjunto Tomada Tripla 10A/20A com Espelho 4x2";
    const cat = catalogMaterials.find((m) => m.name.toLowerCase().includes("tomada tripla"));
    const price = cat ? Number(cat.price) : 31.5;
    items.push({
      kind: "material",
      ref_id: cat?.id,
      description: desc,
      unit: "un",
      quantity: outletTypeCounts.tomada_tripla,
      unitPrice: price,
      totalPrice: outletTypeCounts.tomada_tripla * price,
      category: "Acabamento",
      calculationMemory: `${outletTypeCounts.tomada_tripla} conjunto(s) de tomada tripla (${outletTypeCounts.tomada_tripla * 3} módulos)`,
      supplied_by: getItemSupply(desc),
    });
  }

  if (outletTypeCounts.tomada_quadrupla > 0) {
    const desc = "Conjunto Tomada Quádrupla 10A/20A com Espelho 4x4";
    const cat = catalogMaterials.find(
      (m) =>
        m.name.toLowerCase().includes("tomada quádrupla") ||
        m.name.toLowerCase().includes("tomada quadrupla")
    );
    const price = cat ? Number(cat.price) : 42.0;
    items.push({
      kind: "material",
      ref_id: cat?.id,
      description: desc,
      unit: "un",
      quantity: outletTypeCounts.tomada_quadrupla,
      unitPrice: price,
      totalPrice: outletTypeCounts.tomada_quadrupla * price,
      category: "Acabamento",
      calculationMemory: `${outletTypeCounts.tomada_quadrupla} conjunto(s) de tomada quádrupla (${outletTypeCounts.tomada_quadrupla * 4} módulos)`,
      supplied_by: getItemSupply(desc),
    });
  }

  // Caixas de embutir 4x2
  const totalPointsCount = validPoints.reduce((s, x) => s + Number(x.quantity || 1), 0);
  const boxes4x2Count = Math.ceil(totalPointsCount * 0.9);
  const boxDesc = "Caixa de Embutir 4x2 PVC Amarela";
  const boxCat = catalogMaterials.find((m) => m.name.toLowerCase().includes("4x2"));
  const boxPrice = boxCat ? Number(boxCat.price) : 2.5;

  items.push({
    kind: "material",
    ref_id: boxCat?.id,
    description: boxDesc,
    unit: "un",
    quantity: boxes4x2Count,
    unitPrice: boxPrice,
    totalPrice: boxes4x2Count * boxPrice,
    category: "Infraestrutura",
    calculationMemory: `1 caixa para cada ponto/conjunto`,
    supplied_by: getItemSupply(boxDesc),
  });

  // Quadro de Distribuição (QDF) — apenas quando o serviço realmente reconstrói/substitui o quadro
  if (rebuildBoard) {
    const qdfCapacity = circuits.length <= 8 ? "8/12" : circuits.length <= 16 ? "12/16" : "24/32";
    const qdfDesc = `Quadro de Distribuição de Embutir p/ ${qdfCapacity} Disjuntores com Barramento`;
    const qdfCat = catalogMaterials.find((m) => m.name.toLowerCase().includes("quadro"));
    const qdfPrice = qdfCat ? Number(qdfCat.price) : 85.0;

    items.push({
      kind: "material",
      ref_id: qdfCat?.id,
      description: qdfDesc,
      unit: "un",
      quantity: 1,
      unitPrice: qdfPrice,
      totalPrice: qdfPrice,
      category: "Quadros",
      calculationMemory: `Dimensionado para abrigar ${circuits.length} disjuntores`,
      supplied_by: getItemSupply(qdfDesc),
    });
  }


  return {
    items,
    totalOutletSets,
    totalOutletModules,
    totalPointsCount,
  };
}
import { Circuit } from "@/lib/circuit-calculator";
import {
  TakeoffItem,
  SupplyResponsibility,
  ChecklistInput,
  ServiceType,
} from "./takeoff-types";

export function calculateProtectionTakeoff(
  circuits: Circuit[],
  validPoints: any[],
  projVoltage: number,
  supplyType: string,
  catalogMaterials: any[],
  getItemSupply: (desc: string) => SupplyResponsibility,
  checklist: ChecklistInput = {},
  serviceType: ServiceType = "instalacao_nova"
): TakeoffItem[] {
  const items: TakeoffItem[] = [];
  const spec = checklist.serviceSpec ?? {};

  // Serviços que sempre exigem quadro/proteções novas
  const rebuildBoard =
    serviceType === "instalacao_nova" ||
    serviceType === "troca_quadro" ||
    serviceType === "adequacao_nbr";

  // Instalação de equipamento em modo "substituição" sem necessidade de novo circuito/quadro
  // não deve gerar disjuntores, DR, DPS nem quadro geral.
  const equipSubstOnly =
    serviceType === "instalacao_equipamentos" &&
    spec.equipmentInstall?.mode === "substituicao" &&
    !(spec.equipmentInstall?.needs ?? []).some((n) =>
      ["circuito", "disjuntor", "adequarQuadro"].includes(n)
    );

  // Manutenção pontual: não adiciona proteções novas por padrão.
  const maintenanceOnly = serviceType === "manutencao";

  // Reforma parcial sem adequação de quadro: preserva proteções existentes.
  const reformKeepsBoard =
    serviceType === "reforma" &&
    !(spec.reform?.needs ?? []).includes("adequarQuadro");

  // Se o quadro já é adequado e o serviço não pede troca, evita duplicar disjuntor geral.
  const skipMainBreaker =
    equipSubstOnly ||
    maintenanceOnly ||
    reformKeepsBoard ||
    (!rebuildBoard && checklist.boardAdequate === "sim");

  // Painel novo respeita features escolhidas
  const panelFeatures = spec.panelSwap?.features;
  const panelDrOptOut =
    serviceType === "troca_quadro" && panelFeatures && !panelFeatures.includes("dr");
  const panelDpsOptOut =
    serviceType === "troca_quadro" && panelFeatures && !panelFeatures.includes("dps");

  const skipDR =
    equipSubstOnly || maintenanceOnly || reformKeepsBoard || panelDrOptOut || checklist.hasDR === "sim";
  const skipDPS =
    equipSubstOnly || maintenanceOnly || reformKeepsBoard || panelDpsOptOut || checklist.hasDPS === "sim";

  const skipCircuitBreakers = equipSubstOnly || maintenanceOnly;

  // 1. Disjuntores individuais dos circuitos
  const breakerCountsByRating: Record<number, number> = {};
  circuits.forEach((c) => {
    const r = c.breakerA || 16;
    breakerCountsByRating[r] = (breakerCountsByRating[r] || 0) + 1;
  });

  Object.entries(breakerCountsByRating).forEach(([ratingStr, count]) => {
    if (skipCircuitBreakers) return;
    const rating = Number(ratingStr);
    const desc = `Disjuntor DIN Monopolar ${rating}A Curva C`;
    const catMatch = catalogMaterials.find(
      (m) => m.name.toLowerCase().includes("disjuntor") && m.name.includes(`${rating}a`)
    );
    const unitPrice = catMatch ? Number(catMatch.price) : 14.9;
    const suppliedBy = getItemSupply(desc);

    items.push({
      kind: "material",
      ref_id: catMatch?.id,
      description: desc,
      unit: "un",
      quantity: count,
      unitPrice,
      totalPrice: count * unitPrice,
      category: "Proteção",
      calculationMemory: `${count} disjuntor(es) de ${rating}A para proteção individual`,
      supplied_by: suppliedBy,
    });
  });

  // 2. Disjuntor Geral QDF
  const totalPowerW = validPoints.reduce(
    (s, x) => s + Number(x.power_w || 100) * Number(x.quantity || 1),
    0
  );
  const totalCurrentA = totalPowerW / (projVoltage * 0.92);
  const mainBreakerA = [20, 25, 32, 40, 50, 63, 70, 80, 100].find((b) => b >= totalCurrentA) || 100;
  const mainDesc = `Disjuntor Geral QDF ${
    supplyType === "trifasico"
      ? "Tripolar"
      : supplyType === "bifasico"
      ? "Bipolar"
      : "Monopolar"
  } ${mainBreakerA}A DIN`;

  const mainBreakerCatMatch = catalogMaterials.find(
    (m) =>
      m.name.toLowerCase().includes("disjuntor") &&
      (m.name.toLowerCase().includes("bipolar") || m.name.toLowerCase().includes("tripolar"))
  );
  const mainBreakerPrice = mainBreakerCatMatch
    ? Number(mainBreakerCatMatch.price)
    : supplyType === "monofasico"
    ? 22.0
    : 45.0;

  if (!skipMainBreaker) {
    items.push({
      kind: "material",
      ref_id: mainBreakerCatMatch?.id,
      description: mainDesc,
      unit: "un",
      quantity: 1,
      unitPrice: mainBreakerPrice,
      totalPrice: mainBreakerPrice,
      category: "Proteção",
      calculationMemory: `Dimensionado para carga total de ${(totalPowerW / 1000).toFixed(2)}kW`,
      supplied_by: getItemSupply(mainDesc),
    });
  }

  // 3. Proteção IDR (DR) para áreas molhadas
  const wetAreaPoints = validPoints.filter((pt) =>
    [
      "chuveiro",
      "tug",
      "tomada_dupla",
      "tomada_tripla",
      "tomada_quadrupla",
      "tue",
      "maquina_lavar",
      "lava_louca",
    ].includes(pt.point_type)
  );

  if (wetAreaPoints.length > 0 && !skipDR) {
    const drDesc = "Interruptor Diferencial Residual (IDR) Bipolar 30mA 40A";
    const drCat = catalogMaterials.find(
      (m) => m.name.toLowerCase().includes("dr") || m.name.toLowerCase().includes("diferencial")
    );
    const drPrice = drCat ? Number(drCat.price) : 110.0;

    items.push({
      kind: "material",
      ref_id: drCat?.id,
      description: drDesc,
      unit: "un",
      quantity: 1,
      unitPrice: drPrice,
      totalPrice: drPrice,
      category: "Proteção",
      calculationMemory:
        "Proteção obrigatória contra choques elétricos em áreas molhadas (NBR 5410)",
      supplied_by: getItemSupply(drDesc),
    });
  }

  if (!skipDPS) {
    const dpsCount = supplyType === "trifasico" ? 4 : supplyType === "bifasico" ? 3 : 2;
    const dpsDesc = "Dispositivo de Proteção contra Surtos (DPS) Classe II 20kA 275V";
    const dpsCat = catalogMaterials.find(
      (m) => m.name.toLowerCase().includes("dps") || m.name.toLowerCase().includes("surtos")
    );
    const dpsPrice = dpsCat ? Number(dpsCat.price) : 45.0;

    items.push({
      kind: "material",
      ref_id: dpsCat?.id,
      description: dpsDesc,
      unit: "un",
      quantity: dpsCount,
      unitPrice: dpsPrice,
      totalPrice: dpsCount * dpsPrice,
      category: "Proteção",
      calculationMemory: `${dpsCount} DPS para proteção das fases + neutro contra raios`,
      supplied_by: getItemSupply(dpsDesc),
    });
  }

  return items;
}
import { Circuit } from "@/lib/circuit-calculator";
import { TakeoffItem, SupplyResponsibility } from "./takeoff-types";
import { ServiceSpec } from "./service-spec-types";
import type { ServiceType } from "./takeoff-types";

export function calculateCableTakeoff(
  circuits: Circuit[],
  avgDistance: number,
  catalogMaterials: any[],
  getItemSupply: (desc: string) => SupplyResponsibility,
  serviceType: ServiceType = "instalacao_nova",
  spec: ServiceSpec = {}
): { items: TakeoffItem[]; totalCableMeters: number; cableByGauge: Record<string, number> } {
  // Zera cabeamento quando o serviço não implica passar novos condutores.
  const equipSubstOnlyNoCable =
    serviceType === "instalacao_equipamentos" &&
    spec.equipmentInstall?.mode === "substituicao" &&
    !(spec.equipmentInstall?.needs ?? []).some((n) => n === "fiacao" || n === "circuito");
  const maintenanceOnly = serviceType === "manutencao";
  const reformNoCables =
    serviceType === "reforma" &&
    !(spec.reform?.needs ?? []).some((n) => n === "trocarCabos" || n === "novosCircuitos");

  if (equipSubstOnlyNoCable || maintenanceOnly || reformNoCables) {
    return { items: [], totalCableMeters: 0, cableByGauge: {} };
  }

  const cableMetersByGauge: Record<string, { meters: number; circuitsCount: number; details: string[] }> = {
    "1.5": { meters: 0, circuitsCount: 0, details: [] },
    "2.5": { meters: 0, circuitsCount: 0, details: [] },
    "4.0": { meters: 0, circuitsCount: 0, details: [] },
    "6.0": { meters: 0, circuitsCount: 0, details: [] },
    "10.0": { meters: 0, circuitsCount: 0, details: [] },
    "16.0": { meters: 0, circuitsCount: 0, details: [] },
    "25.0": { meters: 0, circuitsCount: 0, details: [] },
  };

  circuits.forEach((c) => {
    const gaugeKey = (c.cableGauge || 2.5).toFixed(1);
    const dist = c.lengthMeters || avgDistance;
    const conductorMultiplier =
      c.phase === "RS" || c.phase === "RT" || c.phase === "ST" ? 4 : c.phase === "RST" ? 5 : 3;
    const baseMeters = dist * conductorMultiplier;
    const withWasteMeters = Math.ceil(baseMeters * 1.1); // 10% margem de perdas

    if (!cableMetersByGauge[gaugeKey]) {
      cableMetersByGauge[gaugeKey] = { meters: 0, circuitsCount: 0, details: [] };
    }

    cableMetersByGauge[gaugeKey].meters += withWasteMeters;
    cableMetersByGauge[gaugeKey].circuitsCount += 1;
    cableMetersByGauge[gaugeKey].details.push(
      `${c.code} (${c.name}): ${dist}m x ${conductorMultiplier} cond. +10% = ${withWasteMeters}m`
    );
  });

  const items: TakeoffItem[] = [];

  Object.entries(cableMetersByGauge).forEach(([gauge, data]) => {
    if (data.meters <= 0) return;

    const desc = `Cabo Flexível PVC 70°C ${gauge} mm²`;
    const catMatch = catalogMaterials.find(
      (m) =>
        m.name.toLowerCase().includes(`cabo`) &&
        m.name.toLowerCase().includes(gauge.replace(".", ","))
    );

    const unitPrice = catMatch
      ? Number(catMatch.price)
      : gauge === "1.5"
      ? 2.2
      : gauge === "2.5"
      ? 2.8
      : gauge === "4.0"
      ? 4.5
      : gauge === "6.0"
      ? 6.9
      : 11.5;
    const refId = catMatch?.id;
    const suppliedBy = getItemSupply(desc);

    items.push({
      kind: "material",
      ref_id: refId,
      description: desc,
      unit: "m",
      quantity: data.meters,
      unitPrice,
      totalPrice: data.meters * unitPrice,
      category: "Condutores",
      calculationMemory: `${data.meters}m previstos para ${data.circuitsCount} circuito(s)`,
      supplied_by: suppliedBy,
    });
  });

  const totalCableMeters = Object.values(cableMetersByGauge).reduce((s, c) => s + c.meters, 0);
  const cableByGauge = Object.fromEntries(
    Object.entries(cableMetersByGauge).map(([g, data]) => [g, data.meters])
  );

  return { items, totalCableMeters, cableByGauge };
}
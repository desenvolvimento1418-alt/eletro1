import { calculateCircuits, Circuit } from "@/lib/circuit-calculator";
import {
  SupplyResponsibility,
  TakeoffItem,
  TakeoffConfig,
  TakeoffResult,
  ChecklistInput,
  ServiceType,
} from "./takeoff/takeoff-types";
import { calculateCableTakeoff } from "./takeoff/takeoff-cables";
import { calculateProtectionTakeoff } from "./takeoff/takeoff-protections";
import { calculateFinishesTakeoff } from "./takeoff/takeoff-finishes";
import { calculateLaborTakeoff } from "./takeoff/takeoff-labor";
import { resolveServiceEntries, ServiceEntry } from "./takeoff/service-entries";
import { calculateServiceEntryTakeoff } from "./takeoff/takeoff-extra-services";
import { applyManualAdjustments } from "./takeoff/manual-adjustments";

export type {
  SupplyResponsibility,
  TakeoffItem,
  TakeoffConfig,
  TakeoffResult,
  ChecklistInput,
  ServiceType,
};

export function generateProjectTakeoff(
  project: any,
  rooms: any[],
  points: any[],
  catalogMaterials: any[] = [],
  catalogServices: any[] = [],
  config: TakeoffConfig = { defaultMode: "electrician" }
): TakeoffResult {
  // 0. Resolver a lista de serviços do levantamento (um ou vários)
  const baseChecklist: ChecklistInput =
    config.checklist ?? (project?.checklist as ChecklistInput) ?? {};

  const serviceEntries: ServiceEntry[] = resolveServiceEntries({
    services: config.services,
    checklist: baseChecklist,
    serviceType: config.serviceType,
    projectServiceType: project?.service_type,
  });

  // 1. Filtrar exclusivamente pontos vinculados a cômodos ativos
  const validRoomIds = new Set((rooms || []).map((r) => r.id));
  const validPoints = (points || []).filter(
    (pt) => !pt.room_id || validRoomIds.has(pt.room_id)
  );

  if (!rooms || rooms.length === 0 || validPoints.length === 0) {
    // Mesmo sem pontos/cômodos os serviços cadastrados devem ser orçados
    // (ex.: apenas troca de chuveiro ou manutenção pontual).
    const supplyOnly = (desc: string): SupplyResponsibility =>
      config.itemOverrides?.[desc] ?? config.defaultMode;

    const onlyServiceItems: TakeoffItem[] = applyManualAdjustments(
      serviceEntries.flatMap((entry) =>
        calculateServiceEntryTakeoff(
          entry,
          catalogServices,
          catalogMaterials,
          supplyOnly
        )
      ),
      config.manual
    );

    const mTotal = onlyServiceItems
      .filter((i) => i.kind === "material" && i.supplied_by === "electrician")
      .reduce((s, i) => s + i.totalPrice, 0);
    const rawM = onlyServiceItems
      .filter((i) => i.kind === "material")
      .reduce((s, i) => s + i.totalPrice, 0);
    const sTotal = onlyServiceItems
      .filter((i) => i.kind === "service")
      .reduce((s, i) => s + i.totalPrice, 0);

    return {
      items: onlyServiceItems,
      services: serviceEntries,
      materialsTotal: mTotal,
      rawMaterialsTotal: rawM,
      clientMaterialsCount: onlyServiceItems.filter(
        (i) => i.kind === "material" && i.supplied_by === "client"
      ).length,
      servicesTotal: sTotal,
      grandTotal: mTotal + sTotal,
      summary: {
        totalCableMeters: 0,
        cableByGauge: {},
        totalBreakersCount: 0,
        totalPointsCount: 0,
        totalOutletSets: 0,
        totalOutletModules: 0,
      },
    };
  }



  const supplyType = project?.supply_type || "monofasico";
  const projVoltage = Number(project?.voltage === "127/220" ? 220 : project?.voltage || 220);

  // 2. Calcular Circuitos considerando os dimensionamentos customizados
  const circuitSizingMap = config.circuitSizingMap || {};
  const circuits: Circuit[] = calculateCircuits(
    validPoints,
    projVoltage,
    supplyType,
    circuitSizingMap
  );

  // Distância média dos cômodos ao quadro
  const roomDistanceMap = new Map<string, number>();
  rooms.forEach((r) => {
    roomDistanceMap.set(
      r.id,
      Number(r.distance || (r.area ? Math.max(6, Math.round(Math.sqrt(r.area || 10) * 2.5)) : 10))
    );
  });

  const avgDistance =
    rooms.length > 0
      ? Math.round(Array.from(roomDistanceMap.values()).reduce((a, b) => a + b, 0) / rooms.length)
      : 12;

  const getItemSupply = (key: string): SupplyResponsibility => {
    if (config.itemOverrides && config.itemOverrides[key]) {
      return config.itemOverrides[key];
    }
    return config.defaultMode;
  };

  // 3. Executar cálculos dos submódulos com base no serviço principal
  const primary = serviceEntries[0];
  const checklist: ChecklistInput = {
    ...baseChecklist,
    serviceSpec: primary.spec ?? baseChecklist.serviceSpec ?? {},
  };
  const serviceType: ServiceType = primary.serviceType;

  const cables = calculateCableTakeoff(
    circuits,
    avgDistance,
    catalogMaterials,
    getItemSupply,
    serviceType,
    checklist.serviceSpec
  );
  const protections = calculateProtectionTakeoff(
    circuits,
    validPoints,
    projVoltage,
    supplyType,
    catalogMaterials,
    getItemSupply,
    checklist,
    serviceType
  );
  const finishes = calculateFinishesTakeoff(
    circuits,
    validPoints,
    catalogMaterials,
    getItemSupply,
    checklist,
    serviceType
  );
  const labor = calculateLaborTakeoff(
    circuits,
    validPoints,
    catalogServices,
    checklist,
    serviceType
  );

  // 3b. Serviços adicionais: cada um gera mão de obra e materiais próprios.
  const extraItems: TakeoffItem[] = [];

  // Repetições do serviço principal além da primeira execução
  if (primary.quantity > 1) {
    extraItems.push(
      ...calculateServiceEntryTakeoff(
        primary,
        catalogServices,
        catalogMaterials,
        getItemSupply,
        primary.quantity - 1
      )
    );
  }

  serviceEntries.slice(1).forEach((entry) => {
    extraItems.push(
      ...calculateServiceEntryTakeoff(
        entry,
        catalogServices,
        catalogMaterials,
        getItemSupply
      )
    );
  });

  // 4. Consolidar lista final de itens
  const items: TakeoffItem[] = applyManualAdjustments(
    [
      ...cables.items,
      ...protections,
      ...finishes.items,
      ...labor,
      ...extraItems,
    ],
    config.manual
  );


  // 5. Agregação financeira
  const rawMaterialsTotal = items
    .filter((i) => i.kind === "material")
    .reduce((s, i) => s + i.totalPrice, 0);

  const materialsTotal = items
    .filter((i) => i.kind === "material" && i.supplied_by === "electrician")
    .reduce((s, i) => s + i.totalPrice, 0);

  const clientMaterialsCount = items.filter(
    (i) => i.kind === "material" && i.supplied_by === "client"
  ).length;

  const servicesTotal = items
    .filter((i) => i.kind === "service")
    .reduce((s, i) => s + i.totalPrice, 0);

  const grandTotal = materialsTotal + servicesTotal;

  return {
    items,
    services: serviceEntries,
    materialsTotal,
    rawMaterialsTotal,
    clientMaterialsCount,
    servicesTotal,
    grandTotal,
    summary: {
      totalCableMeters: cables.totalCableMeters,
      cableByGauge: cables.cableByGauge,
      totalBreakersCount: circuits.length + 1,
      totalPointsCount: finishes.totalPointsCount,
      totalOutletSets: finishes.totalOutletSets,
      totalOutletModules: finishes.totalOutletModules,
    },
  };
}
import { Circuit, isPointDedicated } from "@/lib/circuit-calculator";
import {
  TakeoffItem,
  ChecklistInput,
  ServiceType,
} from "./takeoff-types";
import {
  laborMultiplier,
  EQUIPMENT_LABELS,
  MAINTENANCE_PROBLEM_LABELS,
} from "./service-spec-types";

export function calculateLaborTakeoff(
  circuits: Circuit[],
  validPoints: any[],
  catalogServices: any[],
  checklist: ChecklistInput = {},
  serviceType: ServiceType = "instalacao_nova"
): TakeoffItem[] {
  const items: TakeoffItem[] = [];
  const spec = checklist.serviceSpec ?? {};
  const multiplier = laborMultiplier(serviceType, spec);
  const equipSubstOnly =
    serviceType === "instalacao_equipamentos" &&
    spec.equipmentInstall?.mode === "substituicao" &&
    !(spec.equipmentInstall?.needs ?? []).some((n) =>
      ["circuito", "fiacao", "disjuntor", "adequarQuadro"].includes(n)
    );
  const maintenanceOnly = serviceType === "manutencao";
  const pointGroups: Record<string, { type: string; label: string; qtySets: number; totalW: number }> = {};

  validPoints.forEach((pt) => {
    const qty = Number(pt.quantity || 1);
    const type = pt.point_type;
    const dedicated = isPointDedicated(pt);

    let key = type;
    let label = pt.name || type.toUpperCase();

    if (type === "tug") {
      key = "tomada_simples";
      label = "Instalação de Tomada Simples";
    } else if (type === "tomada_dupla") {
      key = "tomada_dupla";
      label = "Instalação de Tomada Dupla";
    } else if (type === "tomada_tripla") {
      key = "tomada_tripla";
      label = "Instalação de Tomada Tripla";
    } else if (type === "tomada_quadrupla") {
      key = "tomada_quadrupla";
      label = "Instalação de Tomada Quádrupla";
    } else if (dedicated) {
      key = `dedicated_${pt.id}`;
      label = `Instalação de Circuito Independente (${pt.name || type.toUpperCase()})`;
    } else {
      key = `shared_${type}`;
      label = `Instalação e Passagem de Ponto ${pt.name || type.toUpperCase()}`;
    }

    if (!pointGroups[key]) {
      pointGroups[key] = { type, label, qtySets: 0, totalW: 0 };
    }

    pointGroups[key].qtySets += qty;
    pointGroups[key].totalW += (Number(pt.power_w) || 0) * qty;
  });

  // Substituição pura de equipamento / manutenção pontual: não repetir instalação de cada ponto.
  const skipPointsLoop = equipSubstOnly || maintenanceOnly;

  if (!skipPointsLoop) Object.entries(pointGroups).forEach(([key, g]) => {
    const qty = g.qtySets;
    const isOutlet = ["tomada_simples", "tug", "tomada_dupla", "tomada_tripla", "tomada_quadrupla"].includes(key);

    let catSvc: any = null;

    if (key === "tomada_simples" || key === "tug") {
      catSvc = catalogServices.find(
        (s) => s.name.toLowerCase().includes("tomada simples") || s.name.toLowerCase().includes("tug")
      );
    } else if (key === "tomada_dupla") {
      catSvc = catalogServices.find((s) => s.name.toLowerCase().includes("tomada dupla"));
    } else if (key === "tomada_tripla") {
      catSvc = catalogServices.find((s) => s.name.toLowerCase().includes("tomada tripla"));
    } else if (key === "tomada_quadrupla") {
      catSvc = catalogServices.find(
        (s) =>
          s.name.toLowerCase().includes("tomada quádrupla") ||
          s.name.toLowerCase().includes("tomada quadrupla")
      );
    } else {
      catSvc = catalogServices.find((s) => s.name.toLowerCase().includes(g.type));
    }

    let defaultPrice = 50.0;
    if (key === "tomada_dupla") defaultPrice = 65.0;
    else if (key === "tomada_tripla") defaultPrice = 80.0;
    else if (key === "tomada_quadrupla") defaultPrice = 95.0;
    else if (key.startsWith("dedicated")) defaultPrice = 85.0;

    const unitPrice = (catSvc ? Number(catSvc.price) : defaultPrice) * multiplier;

    items.push({
      kind: "service",
      ref_id: catSvc?.id,
      description: g.label,
      unit: "pt",
      quantity: qty,
      unitPrice,
      totalPrice: qty * unitPrice,
      category: "Mão de Obra",
      calculationMemory: isOutlet
        ? `${qty} conjunto(s) de ${g.label.replace("Instalação de ", "")}${multiplier !== 1 ? ` (fator ${multiplier.toFixed(2)})` : ""}`
        : `${qty} ponto(s) instalados${multiplier !== 1 ? ` (fator ${multiplier.toFixed(2)})` : ""}`,
      supplied_by: "electrician",
    });
  });

  // ===== Serviços específicos por tipo =====

  // Instalação de equipamentos: gerar linhas dedicadas
  if (serviceType === "instalacao_equipamentos" && spec.equipmentInstall) {
    const s = spec.equipmentInstall;
    const equipLabel =
      s.equipment === "outro"
        ? s.equipmentOther || "Equipamento"
        : s.equipment
        ? EQUIPMENT_LABELS[s.equipment]
        : "Equipamento";

    if (s.mode === "substituicao" && !(s.needs && s.needs.length > 0)) {
      items.push({
        kind: "service",
        description: `Substituição de ${equipLabel}`,
        unit: "un",
        quantity: 1,
        unitPrice: 90,
        totalPrice: 90,
        category: "Mão de Obra",
        calculationMemory: "Troca simples — sem passagem de cabo ou novo circuito",
        supplied_by: "electrician",
      });
      // Pequeno material de consumo (conector/fita) usado na troca
      items.push({
        kind: "material",
        description: "Conector/fita isolante para conexão do equipamento",
        unit: "vb",
        quantity: 1,
        unitPrice: 8,
        totalPrice: 8,
        category: "Consumíveis",
        calculationMemory: "Item pontual usado na substituição",
        supplied_by: "electrician",
      });

    } else {
      const needs = s.needs ?? [];
      const complex = needs.includes("circuito") || needs.includes("fiacao");
      items.push({
        kind: "service",
        description: complex
          ? `Instalação de ${equipLabel} com novo circuito`
          : `Instalação de ${equipLabel}`,
        unit: "un",
        quantity: 1,
        unitPrice: complex ? 220 : 140,
        totalPrice: complex ? 220 : 140,
        category: "Mão de Obra",
        calculationMemory:
          needs.length > 0
            ? `Inclui: ${needs.join(", ")}`
            : "Instalação padrão do equipamento",
        supplied_by: "electrician",
      });
    }
  }

  // Manutenção: diagnóstico + reparo
  if (serviceType === "manutencao") {
    const problem = spec.maintenance?.problem;
    const problemLabel = problem ? MAINTENANCE_PROBLEM_LABELS[problem] : "Problema elétrico";
    items.push({
      kind: "service",
      description: `Diagnóstico e reparo — ${problemLabel}`,
      unit: "vb",
      quantity: 1,
      unitPrice: 180,
      totalPrice: 180,
      category: "Mão de Obra",
      calculationMemory: "Inclui tempo técnico de investigação e substituição pontual",
      supplied_by: "electrician",
    });
  }

  // Reforma: serviços extras conforme escopo
  if (serviceType === "reforma" && spec.reform) {
    const needs = spec.reform.needs ?? [];
    if (needs.includes("aumentarPontos") || needs.includes("novasTomadas")) {
      items.push({
        kind: "service",
        description: "Ampliação de pontos elétricos existentes",
        unit: "vb",
        quantity: 1,
        unitPrice: 260,
        totalPrice: 260,
        category: "Mão de Obra",
        calculationMemory: "Serviço disparado pelo escopo da reforma",
        supplied_by: "electrician",
      });
    }
  }

  // Serviço de montagem do QDF
  const qdfSvcCat = catalogServices.find(
    (s) => s.name.toLowerCase().includes("quadro") || s.name.toLowerCase().includes("qdf")
  );
  const qdfSvcPrice = (qdfSvcCat ? Number(qdfSvcCat.price) : 350.0) * multiplier;

  // Só inclui montagem completa de QDF quando o serviço reforma/instala/troca o quadro
  // ou o checklist indica que o quadro atual não é adequado.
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

  if (rebuildBoard && !equipSubstOnly && !maintenanceOnly) {
    items.push({
      kind: "service",
      ref_id: qdfSvcCat?.id,
      description: `Montagem, Conexão e Identificação do Quadro de Distribuição (${circuits.length} circuitos)`,
      unit: "un",
      quantity: 1,
      unitPrice: qdfSvcPrice,
      totalPrice: qdfSvcPrice,
      category: "Mão de Obra",
      calculationMemory: `Montagem do barramento, disjuntores DIN, DPS/DR e anotação técnica`,
      supplied_by: "electrician",
    });
  }

  // Serviço extra: adequação urgente NBR 5410
  if (checklist.needsAdequacy === "sim" && serviceType !== "adequacao_nbr") {
    items.push({
      kind: "service",
      description: "Adequação da instalação existente conforme NBR 5410",
      unit: "vb",
      quantity: 1,
      unitPrice: 450,
      totalPrice: 450,
      category: "Mão de Obra",
      calculationMemory: "Item disparado pelo checklist: instalação existente requer adequação urgente",
      supplied_by: "electrician",
    });
  }

  // Serviço extra: substituição de fiação antiga
  if (checklist.oldWiring === "sim") {
    items.push({
      kind: "service",
      description: "Substituição de fiação antiga sem aterramento",
      unit: "vb",
      quantity: 1,
      unitPrice: 380,
      totalPrice: 380,
      category: "Mão de Obra",
      calculationMemory: "Item disparado pelo checklist: fiação antiga detectada",
      supplied_by: "electrician",
    });
  }

  // Serviço extra: implantar aterramento quando não existe
  if (checklist.hasGrounding === "nao") {
    items.push({
      kind: "service",
      description: "Execução de sistema de aterramento (haste + cordoalha)",
      unit: "vb",
      quantity: 1,
      unitPrice: 320,
      totalPrice: 320,
      category: "Mão de Obra",
      calculationMemory: "Item disparado pelo checklist: imóvel sem aterramento adequado",
      supplied_by: "electrician",
    });
  }

  return items;
}
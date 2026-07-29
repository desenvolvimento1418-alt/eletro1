import { Circuit, CircuitSizingKey } from "./circuit-types";
import { calculateCircuitSizingOptions } from "./circuit-sizing";

const TUE_HEAVY_TYPES = [
  "chuveiro",
  "ar_condicionado",
  "cooktop",
  "forno",
  "microondas",
  "maquina_lavar",
  "secadora",
  "lava_louca",
  "aquecedor",
  "bomba_agua",
  "torneira_eletrica",
  "motor",
  "tue",
];

export function calculateTotalPowerW(pointList: any[]): number {
  if (!pointList) return 0;
  return pointList.reduce((s, x) => {
    const defaultPower =
      x.point_type === "chuveiro"
        ? 5500
        : x.point_type === "ar_condicionado"
        ? 1400
        : x.point_type === "tug"
        ? 100
        : 60;
    return s + Number(x.power_w ?? defaultPower) * Number(x.quantity ?? 1);
  }, 0);
}

export function isPointDedicated(pt: any): boolean {
  if (pt.notes === "dedicated") return true;
  if (pt.notes === "shared") return false;
  const pW = Number(pt.power_w || 0);
  if (TUE_HEAVY_TYPES.includes(pt.point_type) || pW >= 1500) {
    return true;
  }
  return false;
}

export function calculateCircuits(
  pointList: any[],
  projVoltage: number,
  supplyType = "monofasico",
  userSizingOverrides: Record<string, CircuitSizingKey> = {}
): Circuit[] {
  if (!pointList || pointList.length === 0) return [];

  const circs: Circuit[] = [];
  let codeIdx = 1;

  // 1. Iluminação
  const lightPoints = pointList.filter((pt) =>
    ["iluminacao", "luminaria", "spot"].includes(pt.point_type)
  );
  if (lightPoints.length > 0) {
    const pW = lightPoints.reduce(
      (sum, pt) => sum + (Number(pt.power_w) || 60) * Number(pt.quantity || 1),
      0
    );
    const v = Number(lightPoints[0]?.voltage) || 127;
    const curr = pW / (v * 0.92);
    const cId = `c-${codeIdx}`;
    const code = `C${codeIdx++}`;

    const sizingOpts = calculateCircuitSizingOptions("Iluminação", pW, v, 15);
    const selectedKey = userSizingOverrides[cId] || userSizingOverrides[code] || "recomendado";
    const activeOpt = sizingOpts[selectedKey] || sizingOpts.recomendado;

    circs.push({
      id: cId,
      code,
      name: "Iluminação Geral",
      type: "Iluminação",
      voltage: v,
      powerW: pW,
      currentA: curr,
      cableGauge: activeOpt.cableGauge,
      breakerA: activeOpt.breakerA,
      pointsCount: lightPoints.reduce((s, pt) => s + Number(pt.quantity || 1), 0),
      phase: "R",
      lengthMeters: 15,
      voltageDropPercent: activeOpt.voltageDropPercent,
      warnings: [],
      isDedicated: false,
      selectedSizingKey: selectedKey,
      sizingOptions: sizingOpts,
    });
  }

  // Pontos de tomadas
  const nonLightPoints = pointList.filter(
    (pt) => !["iluminacao", "luminaria", "spot"].includes(pt.point_type)
  );

  const sharedPoints = nonLightPoints.filter((pt) => !isPointDedicated(pt));
  const dedicatedPoints = nonLightPoints.filter((pt) => isPointDedicated(pt));

  // 2. Tomadas Gerais (TUGs)
  if (sharedPoints.length > 0) {
    const sharedByVoltage: Record<number, any[]> = {};
    sharedPoints.forEach((pt) => {
      const v = Number(pt.voltage) || projVoltage;
      if (!sharedByVoltage[v]) sharedByVoltage[v] = [];
      sharedByVoltage[v].push(pt);
    });

    Object.entries(sharedByVoltage).forEach(([vStr, pts]) => {
      const v = Number(vStr);
      const pW = pts.reduce(
        (sum, pt) => sum + (Number(pt.power_w) || 100) * Number(pt.quantity || 1),
        0
      );
      const curr = pW / (v * 0.92);
      const cId = `c-${codeIdx}`;
      const code = `C${codeIdx++}`;
      const totalQty = pts.reduce((s, pt) => s + Number(pt.quantity || 1), 0);
      const label = v === 127 ? "Tomadas Gerais (TUGs 127V)" : `Tomadas Gerais (${v}V)`;

      const sizingOpts = calculateCircuitSizingOptions("TUG", pW, v, 20);
      const selectedKey = userSizingOverrides[cId] || userSizingOverrides[code] || "recomendado";
      const activeOpt = sizingOpts[selectedKey] || sizingOpts.recomendado;

      circs.push({
        id: cId,
        code,
        name: label,
        type: "TUG",
        voltage: v,
        powerW: pW,
        currentA: curr,
        cableGauge: activeOpt.cableGauge,
        breakerA: activeOpt.breakerA,
        pointsCount: totalQty,
        phase: supplyType !== "monofasico" ? "S" : "R",
        lengthMeters: 20,
        voltageDropPercent: activeOpt.voltageDropPercent,
        warnings: [],
        isDedicated: false,
        selectedSizingKey: selectedKey,
        sizingOptions: sizingOpts,
      });
    });
  }

  // 3. Circuitos Específicos & Independentes (TUE)
  const phaseSequence: ("R" | "S" | "T" | "RS" | "RT" | "ST")[] =
    supplyType === "trifasico"
      ? ["RS", "ST", "RT"]
      : supplyType === "bifasico"
      ? ["RS"]
      : ["R"];

  dedicatedPoints.forEach((pt, pIdx) => {
    const isChuveiro = pt.point_type === "chuveiro";
    const isAr = pt.point_type === "ar_condicionado";
    const defaultV = isChuveiro || isAr ? 220 : projVoltage;
    const v = Number(pt.voltage) || defaultV;

    const defaultPower = isChuveiro ? 5500 : isAr ? 1400 : 2000;
    const unitPower = Number(pt.power_w) || defaultPower;
    const qty = Number(pt.quantity) || 1;

    for (let i = 0; i < qty; i++) {
      const curr = unitPower / (v * 0.92);
      const cId = `c-${codeIdx}-${i}`;
      const code = `C${codeIdx++}`;

      const name = `TUE - ${pt.name || pt.point_type.toUpperCase()}${
        qty > 1 ? ` #${i + 1}` : ""
      }`;

      const sizingOpts = calculateCircuitSizingOptions("TUE", unitPower, v, 25);
      const selectedKey = userSizingOverrides[cId] || userSizingOverrides[code] || "recomendado";
      const activeOpt = sizingOpts[selectedKey] || sizingOpts.recomendado;

      const warnings: string[] = [];
      if (isChuveiro) {
        warnings.push("Uso obrigatório de DR (IDR 30mA) para proteção pessoal em áreas molhadas (NBR 5410).");
      }

      const assignedPhase = phaseSequence[(pIdx + i) % phaseSequence.length];

      circs.push({
        id: cId,
        code,
        name,
        type: "TUE",
        voltage: v,
        powerW: unitPower,
        currentA: curr,
        cableGauge: activeOpt.cableGauge,
        breakerA: activeOpt.breakerA,
        pointsCount: 1,
        phase: assignedPhase,
        lengthMeters: 25,
        voltageDropPercent: activeOpt.voltageDropPercent,
        warnings,
        isDedicated: true,
        selectedSizingKey: selectedKey,
        sizingOptions: sizingOpts,
      });
    }
  });

  return circs;
}
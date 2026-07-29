import { CircuitSizingKey, SizingOptionDetail } from "./circuit-types";

// Capacidade de Condução de Corrente Iz (PVC 70°C, Método B1, 2 condutores carregados)
const CABLE_IZ_TABLE: Record<number, number> = {
  1.5: 17.5,
  2.5: 24.0,
  4.0: 32.0,
  6.0: 41.0,
  10.0: 57.0,
  16.0: 76.0,
  25.0: 101.0,
  35.0: 125.0,
};

const CABLE_GAUGES = [1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0];
const DIN_BREAKERS = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100];

export function calculateCircuitSizingOptions(
  type: string,
  powerW: number,
  voltage: number,
  lengthMeters = 20,
  pf = 0.92
): Record<CircuitSizingKey, SizingOptionDetail> {
  const ib = powerW / (voltage * pf);
  const isLighting = type.toLowerCase().includes("ilum");
  const minGaugeNbr = isLighting ? 1.5 : 2.5;

  // Queda de tensão (volts) = (2 * L * Ib) / (56 * S)
  const calcVoltageDrop = (gauge: number) => {
    const vDrop = (2 * lengthMeters * ib) / (56 * gauge);
    const dropPercent = (vDrop / voltage) * 100;
    return { vDrop, dropPercent };
  };

  // 1. Recomendado (Equilíbrio NBR 5410: Ib <= In <= Iz)
  let recGauge = CABLE_GAUGES.find((g) => g >= minGaugeNbr && (CABLE_IZ_TABLE[g] || 0) >= ib) || 35.0;
  let recBreaker = DIN_BREAKERS.find((b) => b >= ib) || 100;
  let recIz = CABLE_IZ_TABLE[recGauge] || 41.0;

  if (recBreaker > recIz) {
    const safeGauge = CABLE_GAUGES.find((g) => g >= recGauge && (CABLE_IZ_TABLE[g] || 0) >= recBreaker);
    if (safeGauge) {
      recGauge = safeGauge;
      recIz = CABLE_IZ_TABLE[recGauge] || 41.0;
    }
  }

  // Se a queda de tensão for > 4%, aumenta bitola
  while (recGauge < 35.0 && calcVoltageDrop(recGauge).dropPercent > 4.0) {
    const nextGauge = CABLE_GAUGES.find((g) => g > recGauge);
    if (!nextGauge) break;
    recGauge = nextGauge;
    recIz = CABLE_IZ_TABLE[recGauge] || 41.0;
  }

  // 2. Mais Econômico (Cabo mínimo possível dentro do limite de Ib)
  let ecoGauge = CABLE_GAUGES.find((g) => g >= minGaugeNbr && (CABLE_IZ_TABLE[g] || 0) >= ib * 0.95) || minGaugeNbr;
  let ecoBreaker = DIN_BREAKERS.find((b) => b >= ib * 0.9) || 10;

  // 3. Mais Seguro (Conservador: sobe 1 bitola acima do recomendado para máxima folga térmica)
  const recIndex = CABLE_GAUGES.indexOf(recGauge);
  const segGauge = CABLE_GAUGES[Math.min(CABLE_GAUGES.length - 1, recIndex + 1)];
  const segIz = CABLE_IZ_TABLE[segGauge] || 57.0;
  const segBreaker = DIN_BREAKERS.find((b) => b >= ib && b <= segIz) || recBreaker;

  // Gerar detalhes para cada uma das opções
  const makeOptionDetail = (
    key: CircuitSizingKey,
    title: string,
    badgeText: string,
    badgeVariant: "conditional" | "recommended" | "conservative",
    subtitle: string,
    cableGauge: number,
    breakerA: number,
    bullets: { text: string; isCheck: boolean }[],
    footerNote: string
  ): SizingOptionDetail => {
    const iz = CABLE_IZ_TABLE[cableGauge] || 24.0;
    const { vDrop, dropPercent } = calcVoltageDrop(cableGauge);

    const ibOk = true;
    const inWarning = breakerA < ib;
    const izOk = iz >= ib && iz >= breakerA;
    const dropOk = dropPercent <= 4.0;

    const hasRestrictions = inWarning || !izOk || !dropOk;

    return {
      key,
      title,
      badgeText,
      badgeVariant,
      subtitle,
      cableGauge,
      breakerA,
      ampacityIz: iz,
      voltageDropPercent: Math.round(dropPercent * 100) / 100,
      voltageDropVolts: Math.round(vDrop * 100) / 100,
      ib: Math.round(ib * 100) / 100,
      checks: {
        ib: { value: Math.round(ib * 100) / 100, ok: ibOk },
        in: { value: breakerA, ok: !inWarning, warning: inWarning },
        iz: { value: iz, ok: izOk },
        drop: { value: Math.round(dropPercent * 100) / 100, ok: dropOk },
      },
      bullets,
      footerNote,
      statusText: hasRestrictions ? "Com restrições" : "Aprovado",
      hasRestrictions,
    };
  };

  return {
    economico: makeOptionDetail(
      "economico",
      "Mais econômico",
      "Condicional",
      "conditional",
      "Opção econômica segura",
      ecoGauge,
      ecoBreaker,
      [
        { text: "Menor custo de material", isCheck: true },
        { text: "Menor margem de segurança", isCheck: false },
      ],
      "Válido somente se o método de instalação e a queda de tensão estiverem dentro do permitido."
    ),
    recomendado: makeOptionDetail(
      "recomendado",
      "Recomendado",
      "MAIS USADO",
      "recommended",
      "Equilíbrio entre custo e segurança",
      recGauge,
      recBreaker,
      [
        { text: "Opção mais utilizada nas obras reais", isCheck: true },
        { text: "Boa margem de segurança", isCheck: true },
        { text: "Excelente desempenho", isCheck: true },
      ],
      "Aprovado automaticamente pelas verificações da norma."
    ),
    seguro: makeOptionDetail(
      "seguro",
      "Mais seguro",
      "Conservador",
      "conservative",
      "Opção conservadora",
      segGauge,
      segBreaker,
      [
        { text: "Maior folga térmica", isCheck: true },
        { text: "Menor risco de desarme", isCheck: true },
        { text: "Ideal para instalações exigentes", isCheck: true },
      ],
      "Permitir somente se In ≤ Iz após todos os fatores de correção."
    ),
  };
}
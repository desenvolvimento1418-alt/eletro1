import { Circuit, PhaseBalanceResult } from "./circuit-types";

export function calculatePhaseBalance(circuits: Circuit[], supplyType: string): PhaseBalanceResult {
  let phaseA_W = 0;
  let phaseB_W = 0;
  let phaseC_W = 0;

  circuits.forEach((c) => {
    const p = c.powerW || 0;
    const ph = c.phase || "R";

    if (ph === "R") {
      phaseA_W += p;
    } else if (ph === "S") {
      phaseB_W += p;
    } else if (ph === "T") {
      phaseC_W += p;
    } else if (ph === "RS") {
      phaseA_W += p / 2;
      phaseB_W += p / 2;
    } else if (ph === "RT") {
      phaseA_W += p / 2;
      phaseC_W += p / 2;
    } else if (ph === "ST") {
      phaseB_W += p / 2;
      phaseC_W += p / 2;
    } else if (ph === "RST") {
      phaseA_W += p / 3;
      phaseB_W += p / 3;
      phaseC_W += p / 3;
    }
  });

  const phaseA_A = phaseA_W / (127 * 0.92);
  const phaseB_A = phaseB_W / (127 * 0.92);
  const phaseC_A = phaseC_W / (127 * 0.92);

  const values = supplyType === "bifasico" ? [phaseA_W, phaseB_W] : [phaseA_W, phaseB_W, phaseC_W];
  const maxW = Math.max(...values, 1);
  const minW = Math.min(...values);

  const unbalancePercent = maxW > 0 ? Math.round(((maxW - minW) / maxW) * 100) : 0;
  const isBalanced = unbalancePercent <= 15;

  const warnings: string[] = [];
  if (supplyType !== "monofasico" && !isBalanced && circuits.length > 0) {
    warnings.push(
      `Desequilíbrio de fases em ${unbalancePercent}%. A NBR 5410 recomenda manter a diferença entre fases abaixo de 15% para evitar aquecimento no neutro.`
    );
  }

  return {
    phaseA_W,
    phaseB_W,
    phaseC_W,
    phaseA_A,
    phaseB_A,
    phaseC_A,
    unbalancePercent,
    isBalanced,
    warnings,
  };
}
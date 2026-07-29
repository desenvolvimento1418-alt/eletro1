import { Circuit } from "@/lib/circuit-calculator";

export interface BoardConfig {
  enclosureModules: number; // e.g. 12, 18, 24, 36, 48
  supplyType: "monofasico" | "bifasico" | "trifasico" | string;
  voltage: number;
  mainBreakerA: number;
  hasDR: boolean;
  hasDPS: boolean;
}

export interface BoardModuleOccupancy {
  mainBreakerModules: number;
  drModules: number;
  dpsModules: number;
  branchBreakersModules: number;
  totalOccupiedModules: number;
  enclosureModules: number;
  availableModules: number;
  isOverCapacity: boolean;
  suggestedEnclosureSize: number;
  warningMessage?: string;
}

const ENCLOSURE_SIZES = [8, 12, 18, 24, 36, 48, 54, 72];

export function calculateBoardOccupancy(
  circuits: Circuit[],
  config: BoardConfig
): BoardModuleOccupancy {
  const supply = config.supplyType || "monofasico";

  // 1. Disjuntor Geral
  const mainBreakerModules = supply === "trifasico" ? 3 : supply === "bifasico" ? 2 : 1;

  // 2. DR / IDR Geral
  const drModules = config.hasDR ? (supply === "trifasico" ? 4 : 2) : 0;

  // 3. DPS
  const dpsModules = config.hasDPS ? (supply === "trifasico" ? 4 : supply === "bifasico" ? 3 : 2) : 0;

  // 4. Disjuntores dos Circuitos
  let branchBreakersModules = 0;
  circuits.forEach((c) => {
    // Phase assignment determines poles: RS, RT, ST = 2 poles (2 modules); RST = 3 poles; else 1
    if (c.phase === "RST") {
      branchBreakersModules += 3;
    } else if (c.phase === "RS" || c.phase === "RT" || c.phase === "ST") {
      branchBreakersModules += 2;
    } else {
      branchBreakersModules += 1;
    }
  });

  const totalOccupiedModules =
    mainBreakerModules + drModules + dpsModules + branchBreakersModules;

  // Enclosure capacity
  let enclosureModules = config.enclosureModules || 24;
  if (!enclosureModules || enclosureModules <= 0) {
    enclosureModules = ENCLOSURE_SIZES.find((s) => s >= totalOccupiedModules * 1.2) || 24;
  }

  const availableModules = enclosureModules - totalOccupiedModules;
  const isOverCapacity = availableModules < 0;

  const suggestedEnclosureSize =
    ENCLOSURE_SIZES.find((s) => s >= totalOccupiedModules * 1.2) ||
    ENCLOSURE_SIZES[ENCLOSURE_SIZES.length - 1];

  let warningMessage: string | undefined;
  if (isOverCapacity) {
    warningMessage = `⚠️ ATENÇÃO: O quadro atual (${enclosureModules} módulos) possui capacidade insuficiente. O projeto necessita de ${totalOccupiedModules} módulos. Recomenda-se utilizar um quadro de ${suggestedEnclosureSize} módulos.`;
  } else if (availableModules < 2) {
    warningMessage = `ℹ️ AVISO: O quadro possui apenas ${availableModules} módulo(s) de reserva. A NBR 5410 recomenda ter pelo menos 20% de espaço para expansões futuras (${suggestedEnclosureSize} módulos).`;
  }

  return {
    mainBreakerModules,
    drModules,
    dpsModules,
    branchBreakersModules,
    totalOccupiedModules,
    enclosureModules,
    availableModules,
    isOverCapacity,
    suggestedEnclosureSize,
    warningMessage,
  };
}
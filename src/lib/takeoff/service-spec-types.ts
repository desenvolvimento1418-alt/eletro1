import { ServiceType, ChecklistAnswer } from "./takeoff-types";

export type EquipmentType =
  | "chuveiro"
  | "ar_condicionado"
  | "forno_eletrico"
  | "cooktop"
  | "outro";

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  chuveiro: "Chuveiro",
  ar_condicionado: "Ar-condicionado",
  forno_eletrico: "Forno elétrico",
  cooktop: "Cooktop",
  outro: "Outro equipamento",
};

export type EquipmentInstallMode = "novo" | "substituicao";
export type YesNoUnknown = "sim" | "nao" | "nao_sabe";

export type EquipmentNeed =
  | "disjuntor"
  | "fiacao"
  | "circuito"
  | "tomada"
  | "adequarQuadro";

export const EQUIPMENT_NEED_LABELS: Record<EquipmentNeed, string> = {
  disjuntor: "Instalar disjuntor",
  fiacao: "Passar nova fiação",
  circuito: "Criar novo circuito",
  tomada: "Instalar tomada/ponto",
  adequarQuadro: "Adequar quadro elétrico",
};

export interface EquipmentInstallSpec {
  equipment?: EquipmentType;
  equipmentOther?: string;
  mode?: EquipmentInstallMode;
  hasCircuit?: YesNoUnknown;
  hasBreaker?: ChecklistAnswer;
  hasCable?: ChecklistAnswer;
  needs?: EquipmentNeed[];
}

export type PanelSwapReason =
  | "quadro_pequeno"
  | "quadro_antigo"
  | "falta_protecao"
  | "adequacao_nbr";

export const PANEL_SWAP_REASON_LABELS: Record<PanelSwapReason, string> = {
  quadro_pequeno: "Quadro pequeno",
  quadro_antigo: "Quadro antigo",
  falta_protecao: "Falta de proteção",
  adequacao_nbr: "Adequação NBR 5410",
};

export type PanelFeature = "dr" | "dps" | "maisCircuitos" | "barramento";

export const PANEL_FEATURE_LABELS: Record<PanelFeature, string> = {
  dr: "DR",
  dps: "DPS",
  maisCircuitos: "Mais circuitos",
  barramento: "Barramento novo",
};

export interface PanelSwapSpec {
  reason?: PanelSwapReason;
  features?: PanelFeature[];
}

export type ReformScope = "parcial" | "completa";

export type ReformNeed =
  | "trocarCabos"
  | "aumentarPontos"
  | "adequarQuadro"
  | "novasTomadas"
  | "novosCircuitos";

export const REFORM_NEED_LABELS: Record<ReformNeed, string> = {
  trocarCabos: "Troca de cabos",
  aumentarPontos: "Aumento de pontos",
  adequarQuadro: "Adequação do quadro",
  novasTomadas: "Instalação de novas tomadas",
  novosCircuitos: "Criação de novos circuitos",
};

export interface ReformSpec {
  scope?: ReformScope;
  needs?: ReformNeed[];
}

export type MaintenanceProblem =
  | "tomada_sem_funcionar"
  | "disjuntor_desarmando"
  | "curto_circuito"
  | "aquecimento_cabos"
  | "falha_iluminacao";

export const MAINTENANCE_PROBLEM_LABELS: Record<MaintenanceProblem, string> = {
  tomada_sem_funcionar: "Tomada sem funcionar",
  disjuntor_desarmando: "Disjuntor desarmando",
  curto_circuito: "Curto-circuito",
  aquecimento_cabos: "Aquecimento de cabos",
  falha_iluminacao: "Falha de iluminação",
};

export interface MaintenanceSpec {
  problem?: MaintenanceProblem;
}

export interface ServiceSpec {
  equipmentInstall?: EquipmentInstallSpec;
  panelSwap?: PanelSwapSpec;
  reform?: ReformSpec;
  maintenance?: MaintenanceSpec;
}

export function getDefaultSpec(_serviceType: ServiceType): ServiceSpec {
  return {};
}

/** Normaliza checklist salvo (formato antigo plano OU novo {generic, serviceSpec}). */
export function normalizeStoredChecklist(raw: any): {
  generic: Record<string, any>;
  serviceSpec: ServiceSpec;
} {
  if (!raw || typeof raw !== "object") return { generic: {}, serviceSpec: {} };
  if (raw.generic || raw.serviceSpec) {
    return {
      generic: raw.generic ?? {},
      serviceSpec: raw.serviceSpec ?? {},
    };
  }
  return { generic: raw, serviceSpec: {} };
}

/** Retorna a mão-de-obra multiplicador conforme o tipo de serviço e a spec. */
export function laborMultiplier(
  serviceType: ServiceType,
  spec: ServiceSpec = {}
): number {
  if (serviceType === "instalacao_equipamentos") {
    const s = spec.equipmentInstall;
    if (s?.mode === "substituicao" && !(s.needs && s.needs.length > 0)) return 0.4;
    return 1.0;
  }
  if (serviceType === "reforma") {
    return spec.reform?.scope === "completa" ? 1.4 : 1.15;
  }
  if (serviceType === "troca_quadro") {
    const feats = spec.panelSwap?.features ?? [];
    return feats.length >= 3 ? 1.25 : 1.0;
  }
  if (serviceType === "manutencao") return 0.6;
  return 1.0;
}

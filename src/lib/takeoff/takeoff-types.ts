import { CircuitSizingKey } from "@/lib/circuit-calculator";

export type SupplyResponsibility = "electrician" | "client";

export type ChecklistAnswer = "sim" | "nao" | "obs";

export type ServiceType =
  | "instalacao_nova"
  | "reforma"
  | "manutencao"
  | "troca_quadro"
  | "adequacao_nbr"
  | "instalacao_equipamentos";

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  instalacao_nova: "Instalação elétrica nova",
  reforma: "Reforma elétrica",
  manutencao: "Manutenção",
  troca_quadro: "Troca de quadro elétrico",
  adequacao_nbr: "Adequação elétrica (NBR 5410)",
  instalacao_equipamentos: "Instalação de equipamentos",
};

export interface ChecklistInput {
  hasDR?: ChecklistAnswer;
  hasDPS?: ChecklistAnswer;
  boardAdequate?: ChecklistAnswer;
  hasGrounding?: ChecklistAnswer;
  circuitsIdentified?: ChecklistAnswer;
  cablesHeating?: ChecklistAnswer;
  oldWiring?: ChecklistAnswer;
  needsAdequacy?: ChecklistAnswer;
  notes?: string;
  /** Perguntas técnicas específicas por tipo de serviço. */
  serviceSpec?: import("./service-spec-types").ServiceSpec;
}

export interface TakeoffItem {
  kind: "material" | "service";
  ref_id?: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category: string;
  calculationMemory: string;
  supplied_by: SupplyResponsibility;
  /** "auto" = gerado pelo levantamento; "manual" = incluído pelo usuário. */
  origin?: "auto" | "manual";
  /** Item automático alterado manualmente. */
  edited?: boolean;
  /** Id do item manual de origem. */
  manualId?: string;
}


export interface TakeoffConfig {
  defaultMode: SupplyResponsibility;
  itemOverrides?: Record<string, SupplyResponsibility>;
  circuitSizingMap?: Record<string, CircuitSizingKey>;
  /** Compatibilidade: tipo do serviço principal (quando não há lista de serviços). */
  serviceType?: ServiceType;
  /** Lista de serviços do levantamento (vários serviços na mesma obra). */
  services?: import("./service-entries").ServiceEntry[];
  checklist?: ChecklistInput;
  /** Ajustes manuais do usuário (itens adicionados, editados ou removidos). */
  manual?: import("./manual-adjustments").ManualAdjustments | null;
}



export interface TakeoffResult {
  items: TakeoffItem[];
  /** Serviços considerados neste levantamento (para exibição). */
  services: import("./service-entries").ServiceEntry[];
  materialsTotal: number;
  rawMaterialsTotal: number;
  clientMaterialsCount: number;
  servicesTotal: number;
  grandTotal: number;

  summary: {
    totalCableMeters: number;
    cableByGauge: Record<string, number>;
    totalBreakersCount: number;
    totalPointsCount: number;
    totalOutletSets: number;
    totalOutletModules: number;
  };
}

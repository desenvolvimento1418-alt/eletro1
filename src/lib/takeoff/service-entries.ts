import { ServiceType, SERVICE_TYPE_LABELS } from "./takeoff-types";
import {
  ServiceSpec,
  EQUIPMENT_LABELS,
  MAINTENANCE_PROBLEM_LABELS,
} from "./service-spec-types";

/**
 * Um serviço dentro do levantamento. Um mesmo levantamento pode ter vários
 * (ex.: troca de chuveiro + troca de tomada + instalação de luminária).
 */
export interface ServiceEntry {
  id: string;
  serviceType: ServiceType;
  /** Quantidade de vezes que este serviço será executado. */
  quantity: number;
  /** Respostas das perguntas técnicas específicas deste serviço. */
  spec: ServiceSpec;
  /** Rótulo livre opcional informado pelo usuário. */
  customLabel?: string;
}

function newId(): string {
  return `svc_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function makeServiceEntry(
  serviceType: ServiceType = "instalacao_nova",
  quantity = 1,
  spec: ServiceSpec = {}
): ServiceEntry {
  return { id: newId(), serviceType, quantity: Math.max(1, quantity), spec };
}

/** Rótulo apresentável do serviço, enriquecido com a spec quando existir. */
export function serviceEntryLabel(entry: ServiceEntry): string {
  if (entry.customLabel?.trim()) return entry.customLabel.trim();

  const base = SERVICE_TYPE_LABELS[entry.serviceType] ?? entry.serviceType;

  if (entry.serviceType === "instalacao_equipamentos") {
    const s = entry.spec?.equipmentInstall;
    const equip =
      s?.equipment === "outro"
        ? s?.equipmentOther?.trim()
        : s?.equipment
        ? EQUIPMENT_LABELS[s.equipment]
        : undefined;
    if (equip) {
      return s?.mode === "substituicao"
        ? `Troca/substituição de ${equip}`
        : `Instalação de ${equip}`;
    }
  }

  if (entry.serviceType === "manutencao") {
    const p = entry.spec?.maintenance?.problem;
    if (p) return `Manutenção — ${MAINTENANCE_PROBLEM_LABELS[p]}`;
  }

  if (entry.serviceType === "reforma" && entry.spec?.reform?.scope) {
    return `Reforma elétrica ${entry.spec.reform.scope === "completa" ? "completa" : "parcial"}`;
  }

  return base;
}

function sanitizeEntry(raw: any): ServiceEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const serviceType = raw.serviceType ?? raw.service_type;
  if (!serviceType || !(serviceType in SERVICE_TYPE_LABELS)) return null;
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : newId(),
    serviceType: serviceType as ServiceType,
    quantity: Math.max(1, Number(raw.quantity) || 1),
    spec: (raw.spec && typeof raw.spec === "object" ? raw.spec : {}) as ServiceSpec,
    customLabel: typeof raw.customLabel === "string" ? raw.customLabel : undefined,
  };
}

/**
 * Lê a lista de serviços de qualquer formato salvo:
 * - novo: checklist.services = ServiceEntry[]
 * - antigo: service_type + checklist.serviceSpec (um único serviço)
 */
export function resolveServiceEntries(opts: {
  services?: ServiceEntry[] | null;
  checklist?: any;
  serviceType?: ServiceType | null;
  projectServiceType?: ServiceType | string | null;
}): ServiceEntry[] {
  const fromConfig = (opts.services ?? [])
    .map(sanitizeEntry)
    .filter(Boolean) as ServiceEntry[];
  if (fromConfig.length > 0) return fromConfig;

  const stored = (opts.checklist?.services ?? [])
    .map?.(sanitizeEntry)
    ?.filter(Boolean) as ServiceEntry[] | undefined;
  if (stored && stored.length > 0) return stored;

  const legacyType = (opts.serviceType ||
    opts.projectServiceType ||
    "instalacao_nova") as ServiceType;

  return [
    makeServiceEntry(
      legacyType in SERVICE_TYPE_LABELS ? legacyType : "instalacao_nova",
      1,
      (opts.checklist?.serviceSpec ?? {}) as ServiceSpec
    ),
  ];
}

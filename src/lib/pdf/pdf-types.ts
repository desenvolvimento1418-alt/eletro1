import { Circuit } from "@/lib/circuit-calculator";

export type DocumentType =
  | "projeto_completo"
  | "lista_materiais"
  | "diagrama_unifilar"
  | "diagrama_disjuntores"
  | "orcamento";

export interface PDFExportSections {
  cover: boolean;
  settings: boolean;
  circuitsMemorial: boolean;
  materialsList: boolean;
  breakersDiagram: boolean;
  circuitsLegend: boolean;
  singleLineDiagram: boolean;
  finalBudget: boolean;
  financialSummary: boolean;
}

export interface ProjectPDFData {
  project: any;
  profile?: any;
  rooms: any[];
  points: any[];
  circuits: Circuit[];
  budgets: any[];
  catalogMaterials?: any[];
  catalogServices?: any[];
  tipoDocumento?: DocumentType;
  includeSections?: Partial<PDFExportSections>;
}
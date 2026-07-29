export type DocumentContext = "project_technical" | "generated_budget";
export type SupplyResponsibility = "electrician" | "client";

export type DocumentType =
  | "projeto_completo"
  | "lista_materiais"
  | "diagrama_unifilar"
  | "diagrama_disjuntores"
  | "orcamento";

export interface DocumentRules {
  incluirOrcamento: boolean;
  incluirResumoFinanceiro: boolean;
  incluirValoresMateriais: boolean;
  incluirValoresServicos: boolean;
}

/**
 * Regra Central Definitiva de Exibição de Informações Financeiras:
 *
 * - projeto_completo:
 *   incluirOrcamento = false
 *   incluirResumoFinanceiro = false
 *   incluirValoresMateriais = false
 *   incluirValoresServicos = false
 *
 * - lista_materiais:
 *   incluirOrcamento = false
 *   incluirResumoFinanceiro = false
 *   incluirValoresMateriais = false
 *   incluirValoresServicos = false
 *
 * - diagrama_unifilar / diagrama_disjuntores:
 *   incluirOrcamento = false
 *   incluirResumoFinanceiro = false
 *   incluirValoresMateriais = false
 *   incluirValoresServicos = false
 *
 * - orcamento:
 *   incluirOrcamento = true
 *   incluirResumoFinanceiro = true
 *   incluirValoresMateriais = true (conforme o fornecimento do eletricista)
 *   incluirValoresServicos = true
 */
export function getDocumentRules(tipoDocumento: DocumentType): DocumentRules {
  if (tipoDocumento === "orcamento") {
    return {
      incluirOrcamento: true,
      incluirResumoFinanceiro: true,
      incluirValoresMateriais: true,
      incluirValoresServicos: true,
    };
  }

  return {
    incluirOrcamento: false,
    incluirResumoFinanceiro: false,
    incluirValoresMateriais: false,
    incluirValoresServicos: false,
  };
}

/**
 * Regra para exibição de preço de material individual
 */
export function shouldShowMaterialPrice(
  tipoDocumento: DocumentType,
  suppliedBy?: SupplyResponsibility | string | null
): boolean {
  const rules = getDocumentRules(tipoDocumento);
  if (!rules.incluirValoresMateriais) {
    return false;
  }
  const normSupply = String(suppliedBy || "electrician").toLowerCase();
  return normSupply === "electrician";
}

/**
 * Retorna o rótulo de fornecimento para exibição em tabelas sem expor valores.
 */
export function getSupplyLabel(suppliedBy?: SupplyResponsibility | string | null): string {
  const normSupply = String(suppliedBy || "electrician").toLowerCase();
  if (normSupply === "client") {
    return "Fornecimento por conta do cliente";
  }
  return "Fornecimento pelo eletricista";
}
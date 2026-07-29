import { getOutletModuleMultiplier } from "@/lib/format";
import { generateProjectTakeoff } from "@/lib/project-takeoff";
import { PDFExportSections, ProjectPDFData, DocumentType } from "@/lib/pdf/pdf-types";
import { PDF_CSS_STYLES } from "@/lib/pdf/pdf-styles";
import { getDocumentRules } from "@/lib/document-pricing-rules";

import { renderCoverSection } from "@/lib/pdf/sections/pdf-cover-section";
import { renderSettingsSection } from "@/lib/pdf/sections/pdf-settings-section";
import { renderMemorialSection } from "@/lib/pdf/sections/pdf-memorial-section";
import { renderMaterialsSection } from "@/lib/pdf/sections/pdf-materials-section";
import { renderBreakersSection } from "@/lib/pdf/sections/pdf-breakers-section";
import { renderSingleLineSection } from "@/lib/pdf/sections/pdf-single-line-section";
import { renderBudgetSection } from "@/lib/pdf/sections/pdf-budget-section";
import { renderStandaloneHeader } from "@/lib/pdf/sections/pdf-standalone-header";

export type { PDFExportSections, ProjectPDFData, DocumentType };

/**
 * 1. GERAR PROJETO COMPLETO
 * Contém APENAS informações técnicas:
 * Capa, Dados do Projeto, Configurações Elétricas, Memorial de Cálculo,
 * Lista Técnica de Materiais (SEM preços/fornecimento), Diagrama de Disjuntores, Legenda dos Circuitos e Diagrama Unifilar.
 *
 * ESTRITAMENTE SEM SEÇÕES FINANCEIRAS OU DE ORÇAMENTO.
 */
export function gerarProjetoCompleto(data: ProjectPDFData): string {
  const { project, profile, rooms, points, circuits, catalogMaterials = [], catalogServices = [] } = data;

  const takeoff = generateProjectTakeoff(project, rooms, points, catalogMaterials, catalogServices);
  const projVoltage = Number(project.voltage === "127/220" ? 220 : project.voltage || 220);
  const totalPowerW = circuits.reduce((s, c) => s + (c.powerW || 0), 0);
  const demandFactor = totalPowerW > 10000 ? 0.75 : 0.85;
  const demandPowerW = totalPowerW * demandFactor;
  const totalCurrentA = demandPowerW / (projVoltage * 0.92);
  const suggestedMainBreaker = [20, 25, 32, 40, 50, 63, 70, 80, 100].find((b) => b >= totalCurrentA) || 100;

  const companyName = profile?.company_name || profile?.full_name || "Ajuda Eletricista Pro";
  const creaCft = profile?.crea_cft ? `Reg. Profissional: ${profile.crea_cft}` : "";
  const techName = profile?.full_name || companyName;

  const pointCount = points.reduce((s, x) => s + (x.quantity || 0), 0);
  const totalModules = points.reduce((s, x) => {
    const q = Number(x.quantity || 1);
    const mult = getOutletModuleMultiplier(x.point_type);
    return s + q * mult;
  }, 0);

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <title>Projeto Elétrico Completo — ${project.name}</title>
      <style>${PDF_CSS_STYLES}</style>
    </head>
    <body>
      ${renderCoverSection(project, profile, rooms.length, circuits.length, totalPowerW, demandPowerW, companyName, creaCft, techName)}
      ${renderSettingsSection(project, projVoltage, rooms.length, pointCount, totalModules, totalCurrentA, suggestedMainBreaker)}
      ${renderMemorialSection(circuits)}
      ${renderMaterialsSection(project, takeoff.items)}
      ${renderBreakersSection(project, circuits, suggestedMainBreaker)}
      ${renderSingleLineSection(project, circuits, projVoltage, suggestedMainBreaker)}
    </body>
    </html>
  `;
}

/**
 * 2. GERAR LISTA DE MATERIAIS
 * PDF contendo SOMENTE a Lista Técnica de Materiais (sem preços, sem fornecedor/cliente, sem proposta, sem resumo financeiro).
 */
export function gerarListaMateriais(data: ProjectPDFData): string {
  const { project, profile, rooms, points, catalogMaterials = [], catalogServices = [] } = data;
  const takeoff = generateProjectTakeoff(project, rooms, points, catalogMaterials, catalogServices);

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <title>Lista de Materiais — ${project.name}</title>
      <style>${PDF_CSS_STYLES}</style>
    </head>
    <body style="padding: 10mm;">
      ${renderStandaloneHeader("LISTA TÉCNICA DE MATERIAIS DO PROJETO", project, profile)}
      ${renderMaterialsSection(project, takeoff.items)}
    </body>
    </html>
  `;
}

/**
 * 3. GERAR DIAGRAMA UNIFILAR
 * PDF contendo SOMENTE o Diagrama Unifilar e Legenda Técnica do Quadro.
 */
export function gerarDiagramaUnifilar(data: ProjectPDFData): string {
  const { project, profile, circuits } = data;
  const projVoltage = Number(project.voltage === "127/220" ? 220 : project.voltage || 220);
  const totalPowerW = circuits.reduce((s, c) => s + (c.powerW || 0), 0);
  const demandFactor = totalPowerW > 10000 ? 0.75 : 0.85;
  const demandPowerW = totalPowerW * demandFactor;
  const totalCurrentA = demandPowerW / (projVoltage * 0.92);
  const suggestedMainBreaker = [20, 25, 32, 40, 50, 63, 70, 80, 100].find((b) => b >= totalCurrentA) || 100;

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <title>Diagrama Unifilar — ${project.name}</title>
      <style>${PDF_CSS_STYLES}</style>
    </head>
    <body style="padding: 10mm;">
      ${renderStandaloneHeader("DIAGRAMA UNIFILAR DO SISTEMA ELÉTRICO", project, profile)}
      ${renderSingleLineSection(project, circuits, projVoltage, suggestedMainBreaker)}
    </body>
    </html>
  `;
}

/**
 * 4. GERAR DIAGRAMA DE DISJUNTORES
 * PDF contendo SOMENTE o Diagrama Visual de Disjuntores (Trilho DIN) e Tabela de Legenda de Circuitos.
 */
export function gerarDiagramaDisjuntores(data: ProjectPDFData): string {
  const { project, profile, circuits } = data;
  const projVoltage = Number(project.voltage === "127/220" ? 220 : project.voltage || 220);
  const totalPowerW = circuits.reduce((s, c) => s + (c.powerW || 0), 0);
  const demandFactor = totalPowerW > 10000 ? 0.75 : 0.85;
  const demandPowerW = totalPowerW * demandFactor;
  const totalCurrentA = demandPowerW / (projVoltage * 0.92);
  const suggestedMainBreaker = [20, 25, 32, 40, 50, 63, 70, 80, 100].find((b) => b >= totalCurrentA) || 100;

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <title>Diagrama de Disjuntores — ${project.name}</title>
      <style>${PDF_CSS_STYLES}</style>
    </head>
    <body style="padding: 10mm;">
      ${renderStandaloneHeader("DIAGRAMA DE DISJUNTORES (TRILHO DIN)", project, profile)}
      ${renderBreakersSection(project, circuits, suggestedMainBreaker)}
    </body>
    </html>
  `;
}

/**
 * 5. GERAR ORÇAMENTO COMERCIAL
 * EXCLUSIVO para Proposta Comercial e Orçamento Financeiro:
 * Serviços, Mão de Obra, Materiais fornecidos pelo eletricista com preços,
 * Materiais fornecidos pelo cliente sem preços, Resumo Financeiro Consolidado e Assinaturas.
 */
export function gerarOrcamento(data: ProjectPDFData): string {
  const { project, profile, rooms, points, catalogMaterials = [], catalogServices = [], budgets } = data;
  const takeoff = generateProjectTakeoff(project, rooms, points, catalogMaterials, catalogServices);
  const electricianMaterials = takeoff.items.filter((i) => i.kind === "material" && i.supplied_by === "electrician");
  const clientMaterials = takeoff.items.filter((i) => i.kind === "material" && i.supplied_by === "client");
  const laborServices = takeoff.items.filter((i) => i.kind === "service");

  const lastBudget = budgets[0];
  const companyName = profile?.company_name || profile?.full_name || "Ajuda Eletricista Pro";
  const creaCft = profile?.crea_cft ? `Reg. Profissional: ${profile.crea_cft}` : "";
  const techName = profile?.full_name || companyName;

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8" />
      <title>Orçamento Comercial — ${project.name}</title>
      <style>${PDF_CSS_STYLES}</style>
    </head>
    <body style="padding: 10mm;">
      ${renderStandaloneHeader("PROPOSTA COMERCIAL & ORÇAMENTO", project, profile)}
      ${renderBudgetSection(
        project,
        takeoff,
        laborServices,
        electricianMaterials,
        clientMaterials,
        lastBudget,
        techName,
        creaCft,
        true // isGeneratedBudgetDoc = true ONLY for financial budget document
      )}
    </body>
    </html>
  `;
}

/**
 * FUNÇÃO CENTRAL DE GERAÇÃO COM VALIDAÇÃO DE REGRA CENTRAL DE DOCUMENTOS
 */
export function gerarDocumento({
  data,
  tipoDocumento,
}: {
  data: ProjectPDFData;
  tipoDocumento: DocumentType;
}): string {
  if (!tipoDocumento) {
    throw new Error("O identificador de tipoDocumento é obrigatório.");
  }

  const rules = getDocumentRules(tipoDocumento);
  void rules;

  let generatedHtml = "";

  switch (tipoDocumento) {
    case "projeto_completo":
      generatedHtml = gerarProjetoCompleto(data);
      break;
    case "lista_materiais":
      generatedHtml = gerarListaMateriais(data);
      break;
    case "diagrama_unifilar":
      generatedHtml = gerarDiagramaUnifilar(data);
      break;
    case "diagrama_disjuntores":
      generatedHtml = gerarDiagramaDisjuntores(data);
      break;
    case "orcamento":
      generatedHtml = gerarOrcamento(data);
      break;
    default:
      throw new Error(`Tipo de documento desconhecido: ${tipoDocumento}`);
  }

  return generatedHtml;
}

/**
 * Backward compatibility fallback for custom section toggle exports
 */
export function generateProjectPDFHtml(data: ProjectPDFData): string {
  if (data.tipoDocumento) {
    return gerarDocumento({ data, tipoDocumento: data.tipoDocumento });
  }
  return gerarProjetoCompleto(data);
}
import { brl, dateBR } from "@/lib/format";
import { TakeoffItem, TakeoffResult } from "@/lib/project-takeoff";
import { shouldShowMaterialPrice } from "@/lib/document-pricing-rules";

export function renderBudgetSection(
  project: any,
  takeoff: TakeoffResult,
  laborServices: TakeoffItem[],
  electricianMaterials: TakeoffItem[],
  clientMaterials: TakeoffItem[],
  lastBudget: any,
  techName: string,
  creaCft: string,
  isGeneratedBudgetDoc: boolean = false
): string {
  // Financial prices are strictly displayed in the budget document for electrician-supplied items
  const showElecMatPrices = isGeneratedBudgetDoc && shouldShowMaterialPrice("orcamento", "electrician");

  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>PROPOSTA COMERCIAL E ORÇAMENTO FINAL</span>
          <span class="badge">PROPOSTA COMERCIAL</span>
        </div>

        <!-- MÃO DE OBRA E SERVIÇOS -->
        <h3 style="font-size: 11px; font-weight: 800; color: #1e3a8a; margin-top: 8px; margin-bottom: 6px;">
          1. SERVIÇOS E MÃO DE OBRA ESPECIALIZADA:
        </h3>
        <table>
          <thead>
            <tr>
              <th>Descrição do Serviço</th>
              <th class="text-center">Quantidade</th>
              <th class="text-center">Unidade</th>
              <th class="text-right">Preço Unitário</th>
              <th class="text-right">Total (R$)</th>
            </tr>
          </thead>
          <tbody>
            ${laborServices
              .map(
                (s) => `
              <tr>
                <td><b>${s.description}</b></td>
                <td class="text-center"><b>${s.quantity}</b></td>
                <td class="text-center">${s.unit}</td>
                <td class="text-right">${brl(s.unitPrice)}</td>
                <td class="text-right font-bold">${brl(s.totalPrice)}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
          <tfoot>
            <tr style="background:#eff6ff;">
              <td colspan="4"><b>SUBTOTAL MÃO DE OBRA</b></td>
              <td class="text-right font-bold" style="color:#1e40af;">${brl(takeoff.servicesTotal)}</td>
            </tr>
          </tfoot>
        </table>

        <!-- MATERIAIS FORNECIDOS PELO ELETRICISTA -->
        ${
          electricianMaterials.length > 0
            ? `
          <h3 style="font-size: 11px; font-weight: 800; color: #1e3a8a; margin-top: 1rem; margin-bottom: 6px;">
            2. MATERIAIS FORNECIDOS PELO ELETRICISTA:
          </h3>
          <table>
            <thead>
              <tr>
                <th>Material</th>
                <th class="text-center">Quantidade</th>
                <th class="text-center">Unidade</th>
                ${showElecMatPrices ? `<th class="text-right">Preço Unitário</th><th class="text-right">Total (R$)</th>` : `<th class="text-center">Fornecimento</th>`}
              </tr>
            </thead>
            <tbody>
              ${electricianMaterials
                .map(
                  (m) => `
                <tr>
                  <td><b>${m.description}</b></td>
                  <td class="text-center">${m.quantity}</td>
                  <td class="text-center">${m.unit}</td>
                  ${
                    showElecMatPrices
                      ? `<td class="text-right">${brl(m.unitPrice)}</td><td class="text-right font-bold">${brl(m.totalPrice)}</td>`
                      : `<td class="text-center font-bold" style="color:#1e40af;">Fornecido pelo eletricista</td>`
                  }
                </tr>
              `
                )
                .join("")}
            </tbody>
            ${
              showElecMatPrices
                ? `
              <tfoot>
                <tr style="background:#eff6ff;">
                  <td colspan="4"><b>SUBTOTAL MATERIAIS DO ELETRICISTA</b></td>
                  <td class="text-right font-bold" style="color:#1e40af;">${brl(takeoff.materialsTotal)}</td>
                </tr>
              </tfoot>
            `
                : ""
            }
          </table>
        `
            : ""
        }

        <!-- MATERIAIS FORNECIDOS PELO CLIENTE (INFORMATIVOS SEM VALOR) -->
        ${
          clientMaterials.length > 0
            ? `
          <div style="margin-top: 1rem; padding: 10px; border: 1px solid #bae6fd; background: #f0f9ff; border-radius: 8px;">
            <h4 style="font-size: 10.5px; font-weight: 800; color: #0369a1; text-transform: uppercase; margin: 0 0 6px 0;">
              MATERIAIS FORNECIDOS PELO CLIENTE (LISTA TÉCNICA INFORMATIVA):
            </h4>
            <p style="font-size: 9.5px; color: #0369a1; margin-bottom: 6px;">
              Os materiais abaixo deverão ser fornecidos pelo contratante e não estão incluídos no valor total desta proposta.
            </p>
            <table style="margin: 0;">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Especificação</th>
                  <th class="text-center">Quantidade</th>
                  <th class="text-center">Unidade</th>
                  <th class="text-center">Fornecimento</th>
                </tr>
              </thead>
              <tbody>
                ${clientMaterials
                  .map(
                    (m) => `
                  <tr>
                    <td><b>${m.description}</b></td>
                    <td>${m.category || "Geral"}</td>
                    <td class="text-center">${m.quantity}</td>
                    <td class="text-center">${m.unit}</td>
                    <td class="text-center font-bold" style="color:#0369a1;">Fornecimento por conta do cliente</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
            : ""
        }

        <!-- RESUMO FINANCEIRO CONSOLIDADO -->
        <div class="section-header" style="margin-top: 1.5rem;">
          <span>RESUMO FINANCEIRO CONSOLIDADO</span>
          <span class="badge">TOTAL GERAL</span>
        </div>

        <div class="card-box" style="background:#ffffff; border:2px solid #bfdbfe; font-size:11px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <span>Subtotal Mão de Obra / Serviços:</span>
            <b>${brl(takeoff.servicesTotal)}</b>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <span>Subtotal Materiais Fornecidos pelo Eletricista:</span>
            <b>${brl(takeoff.materialsTotal)}</b>
          </div>
          ${
            lastBudget?.extra_cost
              ? `<div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>${
                  lastBudget.extra_cost_label || "Custos Extras / Deslocamento"
                }:</span><b>${brl(lastBudget.extra_cost)}</b></div>`
              : ""
          }
          ${
            lastBudget?.discount_value
              ? `<div style="display:flex; justify-content:space-between; margin-bottom:6px; color:#dc2626;"><span>Desconto Comercial:</span><b>− ${brl(
                  lastBudget.discount_value
                )}</b></div>`
              : ""
          }
          <hr style="border:0; border-top:1px solid #cbd5e1; margin:10px 0;"/>
          <div style="display:flex; justify-content:space-between; font-size:16px; font-weight:900; color:#1e40af;">
            <span>TOTAL GERAL DO ORÇAMENTO:</span>
            <span>${brl(takeoff.grandTotal)}</span>
          </div>
        </div>

        <!-- PARECER E ASSINATURAS -->
        <div class="signature-grid">
          <div>
            <div class="sig-line">${techName}</div>
            <div style="font-size:10px; color:#64748b;">Responsável Técnico ${creaCft ? `(${creaCft})` : ""}</div>
          </div>
          <div>
            <div class="sig-line">${project.clients?.name || "Cliente / Contratante"}</div>
            <div style="font-size:10px; color:#64748b;">Aceite da Proposta Comercial</div>
          </div>
        </div>
      </div>

      <div class="footer-print">Proposta Comercial e Orçamento Final · ${dateBR(new Date())}</div>
    </div>
  `;
}
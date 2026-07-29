import { TakeoffItem } from "@/lib/project-takeoff";

export function renderMaterialsSection(
  project: any,
  materialsList: TakeoffItem[]
): string {
  const allMaterials = materialsList.filter((i) => i.kind === "material");

  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>4. LISTA TÉCNICA DE MATERIAIS DO PROJETO</span>
          <span class="badge">ESPECIFICAÇÃO TÉCNICA</span>
        </div>

        <p style="color: #475569; font-size: 10px; margin-bottom: 12px;">
          Relação consolidada de condutores, dispositivos de proteção, caixas e acabamentos dimensionados para a execução da instalação elétrica conforme NBR 5410.
        </p>

        ${
          allMaterials.length === 0
            ? `<p style="color:#64748b; font-size:10px; margin-bottom:14px;">Nenhum material cadastrado para esta obra.</p>`
            : `
            <table>
              <thead>
                <tr>
                  <th style="width: 60%;">Material</th>
                  <th class="text-center" style="width: 20%;">Quantidade</th>
                  <th class="text-center" style="width: 20%;">Unidade</th>
                </tr>
              </thead>
              <tbody>
                ${allMaterials
                  .map(
                    (m) => `
                  <tr>
                    <td><b>${m.description}</b></td>
                    <td class="text-center font-bold"><b>${m.quantity}</b></td>
                    <td class="text-center">${m.unit}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          `
        }
      </div>

      <div class="footer-print">Lista Técnica de Materiais (Documento Técnico) · ${project.name}</div>
    </div>
  `;
}
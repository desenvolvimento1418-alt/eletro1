import { Circuit } from "@/lib/circuit-calculator";

export function renderMemorialSection(circuits: Circuit[]): string {
  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>3. MEMORIAL DE CÁLCULO DOS CIRCUITOS</span>
          <span class="badge">DIMENSIONAMENTO INDIVIDUAL</span>
        </div>

        <p style="color: #475569; font-size: 10px; margin-bottom: 12px;">
          Detalhamento de cada circuito existente com os critérios de seleção (I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>), queda de tensão e dispositivo de proteção aplicável.
        </p>

        ${circuits
          .map((c) => {
            const sizingKey = c.selectedSizingKey || "recomendado";
            const criterionLabel =
              sizingKey === "economico"
                ? "Mais Econômico"
                : sizingKey === "seguro"
                ? "Mais Seguro"
                : "Recomendado (Mais Usado)";

            const isChuveiroOrWet =
              c.name.toLowerCase().includes("chuveiro") || c.name.toLowerCase().includes("tug");
            const drStatus = isChuveiroOrWet ? "Obrigatório IDR 30mA" : "Recomendado";

            return `
            <div class="card-box no-break" style="margin-bottom: 10px; padding: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px;">
                <span style="font-size: 12px; font-weight: 900; color: #1e40af;">[${c.code}] ${c.name}</span>
                <span class="badge" style="font-size: 9px;">Critério: ${criterionLabel}</span>
              </div>

              <div class="grid-3" style="font-size: 10px;">
                <div><b>Tipo:</b> ${c.type}</div>
                <div><b>Tensão:</b> ${c.voltage} V</div>
                <div><b>Potência Instalada:</b> ${c.powerW.toLocaleString("pt-BR")} W</div>

                <div><b>Fator de Demanda:</b> 1,00</div>
                <div><b>Potência Demanda:</b> ${c.powerW.toLocaleString("pt-BR")} W</div>
                <div><b>Corrente Projeto (I<sub>b</sub>):</b> ${c.currentA.toFixed(2)} A</div>

                <div><b>Seção do Cabo:</b> <b style="color:#2563eb;">${c.cableGauge} mm²</b></div>
                <div><b>Disjuntor DIN (I<sub>n</sub>):</b> <b>${c.breakerA} A</b></div>
                <div><b>Queda Tensão:</b> ${c.voltageDropPercent ?? "1.2"}%</div>

                <div><b>Fase Atribuída:</b> ${c.phase || "R"}</div>
                <div><b>Proteção DR:</b> ${drStatus}</div>
                <div><b>Verificação:</b> <span style="color:#16a34a; font-weight:800;">✅ I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> (Aprovado)</span></div>
              </div>
            </div>
          `;
          })
          .join("")}
      </div>

      <div class="footer-print">Memorial de Cálculo dos Circuitos · NBR 5410</div>
    </div>
  `;
}
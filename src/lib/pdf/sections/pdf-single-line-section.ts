import { Circuit } from "@/lib/circuit-calculator";

export function renderSingleLineSection(
  project: any,
  circuits: Circuit[],
  projVoltage: number,
  suggestedMainBreaker: number
): string {
  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>7. DIAGRAMA UNIFILAR DO SISTEMA</span>
          <span class="badge">ESQUEMA UNIFILAR</span>
        </div>

        <div class="unifilar-box">
          <div style="background:#0f172a; color:#ffffff; padding:6px 12px; border-radius:6px; font-weight:bold; font-size:10px; display:inline-block;">
            ⚡ REDE DA CONCESSIONÁRIA / ENTRADA (${project.supply_type?.toUpperCase() || "MONOFÁSICO"} ${projVoltage}V)
          </div>

          <div class="unifilar-line"></div>

          <div style="border: 2px solid #0f172a; padding: 8px; border-radius: 8px; display: inline-block; background: #f8fafc; font-weight: bold;">
            DISJUNTOR GERAL QDF: ${suggestedMainBreaker}A DIN | IDR 40A 30mA | DPS 20kA 275V
          </div>

          <div class="unifilar-line"></div>
          <div class="unifilar-busbar"></div>

          <div class="grid-3" style="margin-top: 1rem; text-align: left;">
            ${circuits
              .map(
                (c) => `
              <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc;">
                <div style="font-weight: 900; color: #2563eb; font-size: 11px;">${c.code} — ${c.name}</div>
                <div style="font-size: 9.5px; color: #475569; margin-top: 4px;">
                  • Disjuntor: <b>${c.breakerA}A DIN</b><br/>
                  • Condutor: <b>${c.cableGauge} mm²</b><br/>
                  • Carga: <b>${c.powerW}W (${c.currentA.toFixed(1)}A)</b>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="footer-print">Esquema Unifilar · NBR 5410</div>
    </div>
  `;
}
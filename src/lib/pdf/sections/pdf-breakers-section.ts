import { Circuit } from "@/lib/circuit-calculator";

export function renderBreakersSection(
  project: any,
  circuits: Circuit[],
  suggestedMainBreaker: number
): string {
  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>5. DIAGRAMA VISUAL DE DISJUNTORES (TRILHO DIN)</span>
          <span class="badge">GABINETE QDF</span>
        </div>

        <div class="din-rail">
          <!-- DJ Geral -->
          <div class="breaker-module">
            <div class="breaker-top-tag">10 mm²</div>
            <div class="breaker-body">
              <span style="font-size:7px; font-weight:900;">GERAL</span>
              <div class="breaker-switch"></div>
              <span style="font-size:8px; font-weight:900;">${suggestedMainBreaker}A</span>
            </div>
            <div class="breaker-bottom-amp">${suggestedMainBreaker}A</div>
            <div class="breaker-code">DJ</div>
          </div>

          <!-- IDR -->
          <div class="breaker-module double">
            <div class="breaker-top-tag">10 mm²</div>
            <div class="breaker-body">
              <span style="font-size:7px; font-weight:900; color:#2563eb;">IDR 30mA</span>
              <div class="breaker-switch"></div>
              <span style="font-size:8px; font-weight:900;">40A</span>
            </div>
            <div class="breaker-bottom-amp">40A</div>
            <div class="breaker-code">DR</div>
          </div>

          <!-- DPS -->
          <div class="breaker-module">
            <div class="breaker-top-tag">10 mm²</div>
            <div class="breaker-body">
              <span style="font-size:7px; font-weight:900; color:#b45309;">DPS</span>
              <div class="breaker-switch" style="background:#b45309;"></div>
              <span style="font-size:8px; font-weight:900;">20kA</span>
            </div>
            <div class="breaker-bottom-amp">275V</div>
            <div class="breaker-code">DPS</div>
          </div>

          <!-- Circuitos derivativos -->
          ${circuits
            .map(
              (c) => `
            <div class="breaker-module">
              <div class="breaker-top-tag">${c.cableGauge}mm²</div>
              <div class="breaker-body">
                <span style="font-size:7px; font-weight:900;">${c.code}</span>
                <div class="breaker-switch"></div>
                <span style="font-size:8px; font-weight:900;">${c.breakerA}A</span>
              </div>
              <div class="breaker-bottom-amp">${c.breakerA}A</div>
              <div class="breaker-code">${c.code}</div>
            </div>
          `
            )
            .join("")}
        </div>

        <!-- LEGENDA DOS CIRCUITOS -->
        <div class="section-header" style="margin-top: 2rem;">
          <span>6. LEGENDA TÉCNICA DOS CIRCUITOS</span>
          <span class="badge">RESUMO</span>
        </div>

        <table>
          <thead>
            <tr>
              <th class="text-center">Nº</th>
              <th class="text-center">Circuito</th>
              <th>Descrição / Destino</th>
              <th class="text-center">Tipo</th>
              <th class="text-center">Tensão</th>
              <th class="text-right">Potência</th>
              <th class="text-center">Cabo</th>
              <th class="text-center">Disjuntor</th>
            </tr>
          </thead>
          <tbody>
            ${circuits
              .map(
                (c, idx) => `
              <tr>
                <td class="text-center"><b>${idx + 1}</b></td>
                <td class="text-center font-bold" style="color:#2563eb;">${c.code}</td>
                <td><b>${c.name}</b></td>
                <td class="text-center">${c.type}</td>
                <td class="text-center">${c.voltage} V</td>
                <td class="text-right font-bold">${c.powerW.toLocaleString("pt-BR")} W</td>
                <td class="text-center font-bold" style="color:#2563eb;">${c.cableGauge} mm²</td>
                <td class="text-center font-bold">${c.breakerA} A</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="footer-print">Diagrama de Disjuntores e Legenda · ${project.name}</div>
    </div>
  `;
}
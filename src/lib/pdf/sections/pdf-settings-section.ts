export function renderSettingsSection(
  project: any,
  projVoltage: number,
  roomsCount: number,
  pointCount: number,
  totalModules: number,
  totalCurrentA: number,
  suggestedMainBreaker: number
): string {
  return `
    <div class="page">
      <div>
        <div class="section-header">
          <span>2. CONFIGURAÇÕES TÉCNICAS E PREMISSAS DO PROJETO</span>
          <span class="badge">NORMA NBR 5410</span>
        </div>

        <div class="card-box">
          <div class="grid-2">
            <div>
              <p><b>Tensão Nominal do Sistema:</b> ${projVoltage} V</p>
              <p><b>Tipo de Fornecimento / Fases:</b> ${project.supply_type?.toUpperCase() || "MONOFÁSICO"}</p>
              <p><b>Método de Instalação:</b> B1 (Eletroduto em parede termicamente isolante)</p>
              <p><b>Tipo de Isolação dos Condutores:</b> Cabos Flexíveis PVC 70°C (750V / 1kV)</p>
            </div>
            <div>
              <p><b>Temperatura Ambiente de Referência:</b> 30 °C</p>
              <p><b>Agrupamento Máximo em Eletrodutos:</b> Conforme taxa de ocupação máximo 40%</p>
              <p><b>Equilíbrio entre Fases:</b> Balanceado com diferença técnica < 15%</p>
              <p><b>Proteção contra Choques (DR):</b> IDR 30mA (Geral / Áreas Molhadas)</p>
            </div>
          </div>
        </div>

        <div class="grid-4" style="margin-top: 1rem;">
          <div class="stat-card">
            <div class="stat-lbl">Ambientes</div>
            <div class="stat-val">${roomsCount}</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">Pontos Total</div>
            <div class="stat-val">${pointCount} (${totalModules} móds)</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">Corrente de Projeto (I<sub>b</sub>)</div>
            <div class="stat-val">${totalCurrentA.toFixed(1)} A</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">Disjuntor Geral QDF</div>
            <div class="stat-val">${suggestedMainBreaker} A DIN</div>
          </div>
        </div>
      </div>

      <div class="footer-print">Página de Configurações Técnicas · ${project.name}</div>
    </div>
  `;
}
import { dateBR, PROPERTY_TYPES } from "@/lib/format";

export function renderCoverSection(
  project: any,
  profile: any,
  roomsCount: number,
  circuitsCount: number,
  totalPowerW: number,
  demandPowerW: number,
  companyName: string,
  creaCft: string,
  techName: string
): string {
  return `
    <div class="page">
      <div class="cover-box">
        <div class="header-brand">
          <div>
            <h2 class="brand-title">${companyName}</h2>
            ${creaCft ? `<div style="color: #2563eb; font-weight: 800; font-size: 11px;">${creaCft}</div>` : ""}
            ${profile?.document ? `<div style="color: #64748b; font-size: 10px;">CPF/CNPJ: ${profile.document}</div>` : ""}
          </div>
          <div>
            ${profile?.logo_url ? `<img src="${profile.logo_url}" class="logo-img" alt="Logo" />` : `<span class="badge">AJUDA ELETRICISTA PRO</span>`}
          </div>
        </div>

        <div class="cover-title-area">
          <div class="cover-icon">⚡</div>
          <h1 class="cover-main-title">PROJETO & MEMORIAL TÉCNICO</h1>
          <div class="cover-subtitle">INSTALAÇÕES ELÉTRICAS DE BAIXA TENSÃO (NBR 5410)</div>
        </div>

        <div class="meta-grid">
          <div class="meta-item"><b>Nome do Projeto:</b> ${project.name}</div>
          <div class="meta-item"><b>Cliente / Contratante:</b> ${project.clients?.name || "Não informado"}</div>
          <div class="meta-item"><b>Endereço da Obra:</b> ${project.address || "Não informado"}</div>
          <div class="meta-item"><b>Responsável Técnico:</b> ${techName}</div>
          <div class="meta-item"><b>Data de Emissão:</b> ${dateBR(new Date())}</div>
          <div class="meta-item"><b>Tipo de Instalação:</b> ${PROPERTY_TYPES.find((t) => t.value === project.property_type)?.label || project.property_type}</div>
          <div class="meta-item"><b>Potência Instalada:</b> ${(totalPowerW / 1000).toFixed(2)} kW (${totalPowerW.toLocaleString("pt-BR")} W)</div>
          <div class="meta-item"><b>Potência de Demanda:</b> ${(demandPowerW / 1000).toFixed(2)} kW (${Math.round(demandPowerW).toLocaleString("pt-BR")} W)</div>
          <div class="meta-item"><b>Quantidade de Ambientes:</b> ${roomsCount} cômodo(s)</div>
          <div class="meta-item"><b>Quantidade de Circuitos:</b> ${circuitsCount} circuito(s)</div>
        </div>

        <div class="footer-print">
          Documento elaborado em estrita observância à Norma ABNT NBR 5410 · Emissão via Ajuda Eletricista Pro
        </div>
      </div>
    </div>
  `;
}
import { dateBR } from "@/lib/format";

export function renderStandaloneHeader(
  documentTitle: string,
  project: any,
  profile?: any
): string {
  const companyName = profile?.company_name || profile?.full_name || "Ajuda Eletricista Pro";
  const creaCft = profile?.crea_cft ? `Reg. Profissional: ${profile.crea_cft}` : "";

  return `
    <div style="border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-start;">
      <div>
        <div style="font-size: 10px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 1px;">
          ${companyName} ${creaCft ? `· ${creaCft}` : ""}
        </div>
        <h1 style="font-size: 18px; font-weight: 900; color: #0f172a; margin: 2px 0 4px 0;">
          ${documentTitle}
        </h1>
        <div style="font-size: 11px; color: #475569;">
          <b>Projeto:</b> ${project.name || "Sem nome"} | <b>Cliente:</b> ${project.clients?.name || "Não informado"}
        </div>
      </div>
      <div style="text-align: right; font-size: 10px; color: #64748b;">
        ${profile?.logo_url ? `<img src="${profile.logo_url}" style="max-height: 40px; object-fit: contain; margin-bottom: 4px;" alt="Logo" /><br/>` : ""}
        <b>Emissão:</b> ${dateBR(new Date())}
      </div>
    </div>
  `;
}
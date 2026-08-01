import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Printer, FileText, CheckCircle2, Zap, ShieldCheck, UserCheck } from "lucide-react";
import { downloadElementAsPDF } from "@/lib/pdf-native-exporter";
import { POINT_TYPES, PROPERTY_TYPES, getOutletModuleMultiplier, dateBR } from "@/lib/format";

interface ProjectTechnicalReportTabProps {
  project: any;
  profile?: any;
  rooms: any[];
  points: any[];
  circuits: any[];
  totalPowerW: number;
  totalCurrentA: number;
  suggestedMainBreaker: number;
}

export function ProjectTechnicalReportTab({
  project,
  profile,
  rooms,
  points,
  circuits,
  totalPowerW,
  totalCurrentA,
  suggestedMainBreaker,
}: ProjectTechnicalReportTabProps) {
  const handlePrint = () =>
    downloadElementAsPDF("tech-report-print-area", `memorial-tecnico-${project?.name || "projeto"}`, {
      title: "Memorial Descritivo Tecnico",
      css: ".no-print{display:none!important}",
    });

  const pointCount = points.reduce((s, x) => s + (x.quantity || 0), 0);
  const totalModules = points.reduce((s, x) => {
    const q = Number(x.quantity || 1);
    const mult = getOutletModuleMultiplier(x.point_type);
    return s + q * mult;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center no-print flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> Memorial Descritivo Técnico do Projeto
          </h2>
          <p className="text-xs text-muted-foreground">
            Documento técnico completo pronto para apresentação ao cliente, órgãos fiscalizadores ou acompanhamento na obra.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-1" /> Baixar PDF
        </Button>
      </div>

      <Card className="print-area" id="tech-report-print-area">
        <CardContent className="p-6 space-y-6 text-sm">
          {/* Identificação do Profissional / Empresa */}
          {profile && (
            <div className="flex justify-between items-center border-b pb-4 gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                {profile.logo_url ? (
                  <img src={profile.logo_url} alt="Logo" className="max-h-14 object-contain" />
                ) : (
                  <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                    <Zap className="h-6 w-6" />
                  </div>
                )}
                <div>
                  <h2 className="font-extrabold text-base text-foreground">
                    {profile.company_name || profile.full_name || "Ajuda Eletricista Pro"}
                  </h2>
                  {profile.crea_cft && (
                    <div className="text-xs font-bold text-primary">
                      Registro Profissional: {profile.crea_cft}
                    </div>
                  )}
                  {profile.document && (
                    <div className="text-xs text-muted-foreground">CPF/CNPJ: {profile.document}</div>
                  )}
                </div>
              </div>

              <div className="text-right text-xs text-muted-foreground space-y-0.5">
                {profile.phone && <div>Tel: {profile.phone}</div>}
                {profile.email && <div>E-mail: {profile.email}</div>}
                {profile.address && <div>{profile.address}</div>}
              </div>
            </div>
          )}

          {/* Cabeçalho do Memorial */}
          <div className="border-b pb-4 flex justify-between items-start flex-wrap gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">
                PROJETO DE INSTALAÇÃO ELÉTRICA
              </span>
              <h1 className="text-xl font-black text-primary">{project.name}</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Cliente: <b>{project.clients?.name || "Não informado"}</b> · Imóvel:{" "}
                <b>{PROPERTY_TYPES.find((t) => t.value === project.property_type)?.label}</b>
              </p>
              {project.address && <p className="text-xs text-muted-foreground">Endereço: {project.address}</p>}
            </div>
            <div className="text-right text-xs">
              <span className="font-bold text-primary bg-primary/10 px-2.5 py-1 rounded border border-primary/20">
                MEMORIAL TÉCNICO NBR 5410
              </span>
              <p className="text-muted-foreground mt-1.5">
                Tensão: <b>{project.voltage}V</b> · Sistema: <b>{project.supply_type?.toUpperCase()}</b>
              </p>
              <p className="text-[11px] text-muted-foreground">Data: {dateBR(new Date())}</p>
            </div>
          </div>

          {/* 1. Resumo Elétrico Geral */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-accent" /> 1. Resumo da Carga Instalada (NBR 5410)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-muted/40 border">
              <div>
                <span className="text-[11px] text-muted-foreground block">Total de Ambientes</span>
                <span className="font-bold text-foreground text-base">{rooms.length} cômodo(s)</span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">Total de Pontos / Módulos</span>
                <span className="font-bold text-foreground text-base">{pointCount} conjunto(s) ({totalModules} móds)</span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">Potência Ativa Instalada</span>
                <span className="font-bold text-foreground text-base">{(totalPowerW / 1000).toFixed(2)} kW</span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">Disjuntor Geral Recomendado</span>
                <span className="font-bold text-primary text-base">{suggestedMainBreaker} A DIN</span>
              </div>
            </div>
          </div>

          {/* 2. Pontos por Ambiente */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              2. Quantitativo e Especificação de Pontos por Ambiente
            </h3>
            <div className="space-y-2">
              {rooms.map((r) => {
                const rPoints = points.filter((pt) => pt.room_id === r.id);
                return (
                  <div key={r.id} className="border rounded-xl p-3 bg-card">
                    <div className="font-bold text-foreground border-b pb-1 mb-2 flex justify-between items-center text-xs">
                      <span>🏠 {r.name} ({r.area || 9} m²)</span>
                      <span className="text-[11px] font-normal text-muted-foreground">{r.distance || 8}m do QDF</span>
                    </div>
                    {rPoints.length === 0 ? (
                      <p className="text-xs text-muted-foreground">Sem pontos cadastrados.</p>
                    ) : (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
                        {rPoints.map((pt) => {
                          const label = POINT_TYPES.find((t) => t.value === pt.point_type)?.label;
                          const mult = getOutletModuleMultiplier(pt.point_type);
                          const totalMods = pt.quantity * mult;

                          return (
                            <li key={pt.id} className="flex justify-between pr-2 py-0.5 border-b last:border-0 border-dashed">
                              <span className="font-medium">
                                • {pt.quantity}x {pt.name} ({label}) {mult > 1 ? `[${totalMods} móds]` : ""}
                              </span>
                              {pt.power_w && <span className="text-muted-foreground font-mono">{pt.power_w} W</span>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Divisão de Circuitos */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              3. Tabela de Dimensionamento dos Circuitos (NBR 5410)
            </h3>
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/60 text-muted-foreground font-bold uppercase">
                    <th className="py-2 px-2 text-center w-12">Circ.</th>
                    <th className="py-2 px-2 text-left">Descrição</th>
                    <th className="py-2 px-2 text-center">Tensão</th>
                    <th className="py-2 px-2 text-right">Potência</th>
                    <th className="py-2 px-2 text-right">Corrente (A)</th>
                    <th className="py-2 px-2 text-center">Seção Cabo</th>
                    <th className="py-2 px-2 text-center">Disjuntor DIN</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {circuits.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-2 font-black text-primary text-center">{c.code}</td>
                      <td className="py-2 px-2 font-semibold">{c.name}</td>
                      <td className="py-2 px-2 text-center">{c.voltage}V</td>
                      <td className="py-2 px-2 text-right font-mono">{c.powerW}W</td>
                      <td className="py-2 px-2 text-right font-mono font-bold">{c.currentA.toFixed(1)}A</td>
                      <td className="py-2 px-2 text-center font-bold text-primary">{c.cableGauge} mm²</td>
                      <td className="py-2 px-2 text-center font-bold">{c.breakerA} A</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Declaração de Conformidade & Bloco de Assinaturas */}
          <div className="pt-4 border-t space-y-6">
            <div className="p-3.5 rounded-xl bg-muted/40 border text-xs text-muted-foreground space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Declaração de Conformidade Técnica
              </div>
              <p className="leading-relaxed">
                Este memorial técnico e dimensionamento foi elaborado em estrita conformidade com os requisitos da norma brasileira
                <b> NBR 5410</b> (Instalações Elétricas de Baixa Tensão), considerando a capacidade de condução de corrente, critérios de queda de tensão e proteção por disjuntores DIN e IDR.
              </p>
            </div>

            {/* Bloco de Assinaturas */}
            <div className="grid grid-cols-2 gap-8 pt-6">
              <div className="text-center space-y-1">
                <div className="border-b border-foreground/40 pb-1 font-bold text-xs text-foreground">
                  {profile?.company_name || profile?.full_name || "Eletricista Responsável"}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Responsável Técnico {profile?.crea_cft ? `· ${profile.crea_cft}` : ""}
                </div>
              </div>

              <div className="text-center space-y-1">
                <div className="border-b border-foreground/40 pb-1 font-bold text-xs text-foreground">
                  {project.clients?.name || "Cliente / Contratante"}
                </div>
                <div className="text-[11px] text-muted-foreground">Aceite do Memorial do Projeto</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
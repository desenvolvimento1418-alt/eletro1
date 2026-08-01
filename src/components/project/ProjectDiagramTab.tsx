import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { downloadElementAsPDF } from "@/lib/pdf-native-exporter";
import { Printer, MessageCircle, ClipboardCheck, Network, Zap, Shield, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { Circuit } from "@/lib/circuit-calculator";

interface ProjectDiagramTabProps {
  project: any;
  circuits: Circuit[];
  projVoltage: number;
  totalPowerW: number;
  totalCurrentA: number;
  suggestedMainBreaker: number;
}

export function ProjectDiagramTab({
  project,
  circuits,
  projVoltage,
  totalPowerW,
  totalCurrentA,
  suggestedMainBreaker,
}: ProjectDiagramTabProps) {
  const supplyLabel =
    project.supply_type === "trifasico"
      ? "Trifásico (3F + N + PE)"
      : project.supply_type === "bifasico"
      ? "Bifásico (2F + N + PE)"
      : "Monofásico (1F + N + PE)";

  const buildDiagramText = () => {
    let text = `📐 *DIAGRAMA UNIFILAR SIMPLIFICADO* 📐\n`;
    text += `Projeto: ${project.name}\n`;
    text += `Alimentação: ${supplyLabel} · ${projVoltage}V\n`;
    text += `Disjuntor Geral (QDF): ${suggestedMainBreaker}A DIN\n`;
    text += `Potência Total Instalada: ${(totalPowerW / 1000).toFixed(2)} kW (${totalCurrentA.toFixed(1)} A)\n\n`;
    text += `*CIRCUITOS DO QUADRO:* \n`;

    circuits.forEach((c) => {
      text += `[${c.code}] ── [Dj ${c.breakerA}A] ──> Cable ${c.cableGauge}mm² ──> ${c.name} (${c.powerW}W)\n`;
    });

    return text;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildDiagramText());
    toast.success("Esquema do diagrama unifilar copiado!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildDiagramText())}`, "_blank");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center no-print flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Network className="h-5 w-5 text-primary" /> Diagrama Unifilar do Quadro (QDF)
          </h2>
          <p className="text-xs text-muted-foreground">
            Representação gráfica esquemática do padrão de entrada, disjuntor geral, barramento e circuitos alimentadores.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={copyText}>
            <ClipboardCheck className="h-4 w-4" /> Copiar Texto
          </Button>
          <Button variant="outline" size="sm" onClick={sendWhatsapp}>
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </Button>
          <Button variant="outline" size="sm" onClick={() =>
              downloadElementAsPDF("diagram-print-area", `diagrama-unifilar-${project?.name || "projeto"}`, {
                title: "Diagrama Unifilar",
                css: ".no-print{display:none!important}",
              })
            }
          >
            <Printer className="h-4 w-4" /> Baixar PDF
          </Button>
        </div>
      </div>

      <Card className="print-area" id="diagram-print-area">
        <CardHeader className="border-b pb-3">
          <CardTitle className="text-base flex justify-between items-center flex-wrap gap-2">
            <span className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-accent" /> Esquema Unifilar: {project.name}
            </span>
            <span className="text-xs font-mono font-normal bg-secondary px-2.5 py-1 rounded">
              {supplyLabel} · {projVoltage}V
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {circuits.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Cadastre pontos elétricos no projeto para gerar o diagrama unifilar automático.
            </p>
          ) : (
            <div className="space-y-8">
              {/* Entradas & Disjuntor Geral */}
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="px-4 py-2 rounded-md bg-muted text-xs font-mono font-bold text-muted-foreground border">
                  REDE DE CONCESSIONÁRIA / MEDIDOR ({supplyLabel})
                </div>
                <div className="h-6 w-0.5 bg-foreground/40"></div>
                <div className="p-3 rounded-lg bg-primary text-primary-foreground font-bold text-sm text-center shadow-sm w-64 border">
                  <div className="text-[10px] uppercase opacity-80">Disjuntor Geral QDF</div>
                  <div className="text-lg">{suggestedMainBreaker}A DIN</div>
                  <div className="text-[10px] opacity-75">
                    {(totalPowerW / 1000).toFixed(2)} kW · {totalCurrentA.toFixed(1)} A
                  </div>
                </div>
                <div className="h-6 w-0.5 bg-foreground/40"></div>
                <div className="w-full max-w-xl h-2 bg-foreground/60 rounded-full my-1 relative flex justify-around">
                  <span className="absolute -top-5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Barramento Fases / Neutro / Terra (PE)
                  </span>
                </div>
              </div>

              {/* Ramificações dos Circuitos */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {circuits.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg border bg-card hover:border-primary transition space-y-2 relative"
                  >
                    <div className="flex justify-between items-center border-b pb-1.5">
                      <span className="font-bold text-primary text-sm">{c.code}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                        {c.type}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-foreground truncate">{c.name}</div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div className="bg-muted/60 p-1.5 rounded">
                        <span className="text-muted-foreground block text-[9px]">Disjuntor</span>
                        <span className="font-bold text-foreground">{c.breakerA} A DIN</span>
                      </div>
                      <div className="bg-muted/60 p-1.5 rounded">
                        <span className="text-muted-foreground block text-[9px]">Cabo Mínimo</span>
                        <span className="font-bold text-primary">{c.cableGauge} mm²</span>
                      </div>
                    </div>

                    <div className="flex justify-between text-[10px] text-muted-foreground pt-1 border-t">
                      <span>{c.powerW} Watts</span>
                      <span className="font-mono">{c.currentA.toFixed(1)} A</span>
                      <span>{c.voltage} V</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Legenda NBR */}
              <div className="p-3 rounded-md bg-muted/40 border text-xs text-muted-foreground space-y-1">
                <div className="font-bold text-foreground text-[11px] flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" /> Legenda Técnica do Diagrama
                </div>
                <p className="text-[11px]">
                  • <b>Disjuntores:</b> Curva C padrão DIN para cargas indutivas/gerais.
                  <br />• <b>Seções de Condutores:</b> Cabos flexíveis isolamento PVC 70ºC (NBR 5410).
                  <br />• <b>DPS & DR:</b> Recomenda-se instalação de IDR 30mA nos circuitos de tomadas e áreas molhadas.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
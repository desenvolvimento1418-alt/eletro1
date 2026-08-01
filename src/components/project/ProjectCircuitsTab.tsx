import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { downloadElementAsPDF } from "@/lib/pdf-native-exporter";
import { Printer, MessageCircle, ClipboardCheck, SlidersHorizontal, Table } from "lucide-react";
import { toast } from "sonner";
import type { Circuit, CircuitSizingKey } from "@/lib/circuit-calculator";
import { ProjectCircuitSizingView } from "@/components/project/ProjectCircuitSizingView";

interface ProjectCircuitsTabProps {
  projectId?: string;
  circuits: Circuit[];
  projVoltage: number;
  totalPowerW: number;
  totalCurrentA: number;
  suggestedMainBreaker: number;
  onSizingChange?: (sizingMap: Record<string, CircuitSizingKey>) => void;
}

export function ProjectCircuitsTab({
  projectId,
  circuits,
  projVoltage,
  totalPowerW,
  totalCurrentA,
  suggestedMainBreaker,
  onSizingChange,
}: ProjectCircuitsTabProps) {
  const [viewMode, setViewMode] = useState<"define" | "table">("define");
  const storageKey = projectId ? `project_circuit_sizings_${projectId}` : null;

  const [sizingMap, setSizingMap] = useState<Record<string, CircuitSizingKey>>({});

  useEffect(() => {
    if (typeof window !== "undefined" && storageKey) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          setSizingMap(JSON.parse(saved));
        } catch {}
      }
    }
  }, [storageKey]);

  const handleSelectSizing = (circuitId: string, key: CircuitSizingKey) => {
    const nextMap = { ...sizingMap, [circuitId]: key };
    setSizingMap(nextMap);
    if (typeof window !== "undefined" && storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(nextMap));
    }
    if (onSizingChange) {
      onSizingChange(nextMap);
    }
  };

  const buildReportText = () => {
    let text = `⚡ *QUADRO DE CARGAS & CIRCUITOS (NBR 5410)* ⚡\n`;
    text += `Potência Total: ${(totalPowerW / 1000).toFixed(2)} kW (${totalPowerW} W)\n`;
    text += `Corrente Prevista: ${totalCurrentA.toFixed(1)} A\n`;
    text += `Disjuntor Geral Recomendado: ${suggestedMainBreaker} A\n`;
    text += `Tensão do Sistema: ${projVoltage} V\n\n`;
    text += `*DIVISÃO DE CIRCUITOS:*\n`;

    circuits.forEach((c) => {
      text += `• *${c.code}* - ${c.name} (${c.type})\n`;
      text += `  Carga: ${c.powerW}W | ${c.currentA.toFixed(1)}A | Cabo: ${c.cableGauge}mm² | Disjuntor: ${c.breakerA}A DIN\n`;
    });

    return text;
  };

  const copyReport = () => {
    navigator.clipboard.writeText(buildReportText());
    toast.success("Quadro de cargas copiado para a área de transferência!");
  };

  const sendWhatsapp = () => {
    const text = buildReportText();
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="space-y-4" id="circuits-print-area">
      {/* Action Header */}
      <div className="flex justify-between items-center no-print flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold">Quadro de Cargas & Dimensionamento dos Circuitos</h2>
          <p className="text-xs text-muted-foreground">
            Escolha o critério de dimensionamento ideal para cada circuito ou consulte a tabela.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <div className="flex bg-muted p-0.5 rounded-lg">
            <Button
              size="sm"
              variant={viewMode === "define" ? "default" : "ghost"}
              onClick={() => setViewMode("define")}
              className="text-xs h-8"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 mr-1" /> Definição
            </Button>
            <Button
              size="sm"
              variant={viewMode === "table" ? "default" : "ghost"}
              onClick={() => setViewMode("table")}
              className="text-xs h-8"
            >
              <Table className="h-3.5 w-3.5 mr-1" /> Tabela NBR
            </Button>
          </div>

          <Button variant="outline" size="sm" onClick={copyReport}>
            <ClipboardCheck className="h-4 w-4" /> Copiar
          </Button>
          <Button variant="outline" size="sm" onClick={sendWhatsapp}>
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </Button>
          <Button variant="outline" size="sm" onClick={() =>
              downloadElementAsPDF("circuits-print-area", `circuitos-${project?.name || "projeto"}`, {
                title: "Circuitos do Projeto",
                css: ".no-print{display:none!important}",
              })
            }
          >
            <Printer className="h-4 w-4" /> Baixar PDF
          </Button>
        </div>
      </div>

      {/* Main View Mode */}
      {viewMode === "define" ? (
        <ProjectCircuitSizingView
          circuits={circuits}
          selectedSizingMap={sizingMap}
          onSelectSizing={handleSelectSizing}
          onConfirmAndContinue={() => setViewMode("table")}
        />
      ) : (
        <Card>
          <CardContent className="p-4">
            {circuits.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Nenhum ponto elétrico cadastrado para gerar os circuitos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/50 text-xs text-muted-foreground font-semibold uppercase">
                      <th className="py-2.5 px-2 text-left">Circuito</th>
                      <th className="py-2.5 px-2 text-left">Descrição / Destino</th>
                      <th className="py-2.5 px-2 text-center">Tipo</th>
                      <th className="py-2.5 px-2 text-center">Critério</th>
                      <th className="py-2.5 px-2 text-right">Tensão (V)</th>
                      <th className="py-2.5 px-2 text-right">Potência (W)</th>
                      <th className="py-2.5 px-2 text-right">Corrente (A)</th>
                      <th className="py-2.5 px-2 text-center">Cabo (mm²)</th>
                      <th className="py-2.5 px-2 text-center">Disjuntor DIN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {circuits.map((c) => {
                      const modeKey = sizingMap[c.id] || sizingMap[c.code] || c.selectedSizingKey || "recomendado";
                      const modeLabel =
                        modeKey === "economico"
                          ? "Econômico"
                          : modeKey === "seguro"
                          ? "Mais Seguro"
                          : "Recomendado";

                      return (
                        <tr key={c.id} className="border-b hover:bg-muted/30">
                          <td className="py-2 px-2 font-bold text-primary">{c.code}</td>
                          <td className="py-2 px-2 font-medium">{c.name}</td>
                          <td className="py-2 px-2 text-center">
                            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{c.type}</span>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              modeKey === "economico"
                                ? "bg-amber-100 text-amber-800"
                                : modeKey === "seguro"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-blue-100 text-blue-800"
                            }`}>
                              {modeLabel}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right">{c.voltage} V</td>
                          <td className="py-2 px-2 text-right">{c.powerW} W</td>
                          <td className="py-2 px-2 text-right font-mono">{c.currentA.toFixed(1)} A</td>
                          <td className="py-2 px-2 text-center font-bold">{c.cableGauge} mm²</td>
                          <td className="py-2 px-2 text-center font-bold text-foreground">{c.breakerA} A</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-primary/10 font-bold border-t">
                      <td colSpan={4} className="py-2.5 px-2 text-left">TOTAL DA CARGA INSTALADA</td>
                      <td className="py-2.5 px-2 text-right">{projVoltage} V</td>
                      <td className="py-2.5 px-2 text-right">{totalPowerW} W</td>
                      <td className="py-2.5 px-2 text-right font-mono">{totalCurrentA.toFixed(1)} A</td>
                      <td className="py-2.5 px-2 text-center">—</td>
                      <td className="py-2.5 px-2 text-center text-primary">Geral {suggestedMainBreaker}A</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
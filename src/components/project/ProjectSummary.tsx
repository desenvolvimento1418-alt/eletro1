import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cpu, Zap } from "lucide-react";
import { brl } from "@/lib/format";

interface ProjectSummaryProps {
  roomsCount: number;
  pointCount: number;
  circuitsCount: number;
  lastSaleTotal: number;
  totalPowerW: number;
  totalCurrentA: number;
  suggestedMainBreaker: number;
}

export function ProjectSummary({
  roomsCount,
  pointCount,
  circuitsCount,
  lastSaleTotal,
  totalPowerW,
  totalCurrentA,
  suggestedMainBreaker,
}: ProjectSummaryProps) {
  // Fator de demanda conforme curva típica NBR 5410
  const demandFactor = totalPowerW > 10000 ? 0.75 : 0.85;
  const demandPowerW = totalPowerW * demandFactor;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground">Ambientes</div>
            <div className="text-2xl font-bold">{roomsCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground">Pontos</div>
            <div className="text-2xl font-bold">{pointCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground">Circuitos Previstos</div>
            <div className="text-2xl font-bold text-primary">{circuitsCount}</div>
          </CardContent>
        </Card>
        <Card className="bg-accent/10 border-accent">
          <CardContent className="p-3">
            <div className="text-xs text-muted-foreground">Última venda</div>
            <div className="text-lg font-bold">{brl(lastSaleTotal)}</div>
          </CardContent>
        </Card>
      </div>

      {pointCount > 0 && (
        <Card className="bg-primary/5 border-primary/20 no-print">
          <CardHeader className="py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-4 w-4" /> Estimativa da Carga & Demanda (NBR 5410)
              </span>
              <span className="text-[10px] font-mono bg-primary/10 text-primary px-2 py-0.5 rounded border border-primary/20">
                Fator de Demanda: {demandFactor * 100}%
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Carga Instalada</span>
              <span className="font-bold text-foreground text-sm">
                {(totalPowerW / 1000).toFixed(2)} kW
              </span>
              <span className="text-[10px] text-muted-foreground block">
                {totalPowerW.toLocaleString("pt-BR")} W
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Carga de Demanda</span>
              <span className="font-bold text-foreground text-sm">
                {(demandPowerW / 1000).toFixed(2)} kW
              </span>
              <span className="text-[10px] text-muted-foreground block">
                {Math.round(demandPowerW).toLocaleString("pt-BR")} W
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Corrente Prevista (I<sub>b</sub>)</span>
              <span className="font-bold text-foreground text-sm">{totalCurrentA.toFixed(1)} A</span>
              <span className="text-[10px] text-muted-foreground block">Corrente de linha</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Disjuntor Geral QDF</span>
              <span className="font-extrabold text-primary text-sm">{suggestedMainBreaker} A DIN</span>
              <span className="text-[10px] text-muted-foreground block">Proteção do padrão</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
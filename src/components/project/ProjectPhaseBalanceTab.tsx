import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, Zap } from "lucide-react";
import { brl } from "@/lib/format";
import { calculatePhaseBalance, Circuit } from "@/lib/circuit-calculator";

interface ProjectPhaseBalanceTabProps {
  circuits: Circuit[];
  supplyType: string;
  projVoltage: number;
}

export function ProjectPhaseBalanceTab({ circuits, supplyType, projVoltage }: ProjectPhaseBalanceTabProps) {
  const balance = calculatePhaseBalance(circuits, supplyType);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center no-print flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 text-accent" /> Balanceamento de Fases (NBR 5410)
          </h2>
          <p className="text-xs text-muted-foreground">
            Aferição do equilíbrio de carga entre fases em ligações Bifásicas e Trifásicas.
          </p>
        </div>
        <span className="text-xs font-mono font-bold bg-secondary px-3 py-1.5 rounded">
          Sistema: {supplyType.toUpperCase()} ({projVoltage}V)
        </span>
      </div>

      {balance.warnings.length > 0 && (
        <div className="p-3 rounded-lg bg-warning/15 border border-warning/30 text-warning-foreground text-xs flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div>
            <b>Atenção técnica:</b>
            <p>{balance.warnings[0]}</p>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="py-2.5">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Fase A (R)</CardTitle>
          </CardHeader>
          <CardContent className="py-2">
            <div className="text-2xl font-black text-foreground">{balance.phaseA_W.toFixed(0)} W</div>
            <div className="text-xs font-mono text-muted-foreground mt-0.5">{balance.phaseA_A.toFixed(1)} Amperes</div>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="py-2.5">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Fase B (S)</CardTitle>
          </CardHeader>
          <CardContent className="py-2">
            <div className="text-2xl font-black text-foreground">{balance.phaseB_W.toFixed(0)} W</div>
            <div className="text-xs font-mono text-muted-foreground mt-0.5">{balance.phaseB_A.toFixed(1)} Amperes</div>
          </CardContent>
        </Card>

        {supplyType === "trifasico" && (
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader className="py-2.5">
              <CardTitle className="text-xs font-bold uppercase text-muted-foreground">Fase C (T)</CardTitle>
            </CardHeader>
            <CardContent className="py-2">
              <div className="text-2xl font-black text-foreground">{balance.phaseC_W.toFixed(0)} W</div>
              <div className="text-xs font-mono text-muted-foreground mt-0.5">{balance.phaseC_A.toFixed(1)} Amperes</div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center justify-between">
            <span>Resumo de Distribuição de Circuitos</span>
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
              balance.isBalanced ? "bg-success/20 text-success" : "bg-warning/20 text-warning"
            }`}>
              {balance.isBalanced ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Fases Equilibradas ({balance.unbalancePercent}% dif.)
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" /> Desequilíbrio de {balance.unbalancePercent}%
                </>
              )}
            </span>
          </CardTitle>
          <CardDescription>Atribuição atual dos circuitos às fases da rede elétrica</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto border rounded-md">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/60 text-muted-foreground font-semibold uppercase">
                  <th className="py-2 px-3 text-left">Circuito</th>
                  <th className="py-2 px-3 text-left">Descrição</th>
                  <th className="py-2 px-2 text-center">Fase</th>
                  <th className="py-2 px-3 text-right">Potência (W)</th>
                  <th className="py-2 px-3 text-right">Corrente (A)</th>
                  <th className="py-2 px-3 text-center">Disjuntor</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {circuits.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="py-2 px-3 font-bold text-primary">{c.code}</td>
                    <td className="py-2 px-3 font-medium">{c.name}</td>
                    <td className="py-2 px-2 text-center">
                      <span className="font-mono font-bold bg-secondary px-2 py-0.5 rounded">
                        {c.phase || "R"}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">{c.powerW} W</td>
                    <td className="py-2 px-3 text-right font-mono">{c.currentA.toFixed(1)} A</td>
                    <td className="py-2 px-3 text-center font-bold">{c.breakerA}A DIN</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
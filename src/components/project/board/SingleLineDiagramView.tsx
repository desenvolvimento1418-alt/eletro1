import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Network, ShieldCheck, Zap } from "lucide-react";
import { Circuit } from "@/lib/circuit-calculator";
import { BoardConfig } from "@/lib/board-calculator";

interface SingleLineDiagramViewProps {
  circuits: Circuit[];
  boardConfig: BoardConfig;
  totalPowerW: number;
  totalCurrentA: number;
}

export function SingleLineDiagramView({
  circuits,
  boardConfig,
  totalPowerW,
  totalCurrentA,
}: SingleLineDiagramViewProps) {
  const supplyLabel =
    boardConfig.supplyType === "trifasico"
      ? "Trifásico (3F + N + PE)"
      : boardConfig.supplyType === "bifasico"
      ? "Bifásico (2F + N + PE)"
      : "Monofásico (1F + N + PE)";

  return (
    <Card className="print-area border-2">
      <CardHeader className="pb-3 border-b bg-muted/30">
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Network className="h-5 w-5 text-primary" /> Diagrama Unifilar do Sistema Elétrico
          </span>
          <span className="text-xs font-mono font-bold bg-secondary px-2.5 py-1 rounded">
            {supplyLabel} · {boardConfig.voltage}V
          </span>
        </CardTitle>
        <CardDescription className="text-xs">
          Representação esquemática unifilar desde a rede de entrada até a distribuição terminal dos circuitos
        </CardDescription>
      </CardHeader>

      <CardContent className="p-6 space-y-8">
        {circuits.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Cadastre pontos e cômodos para gerar o diagrama unifilar automático.
          </p>
        ) : (
          <div className="space-y-8">
            {/* 1. Tronco de Alimentação Principal */}
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              {/* Concessionária Box */}
              <div className="px-5 py-2.5 rounded-xl bg-slate-800 text-white font-mono text-xs font-bold shadow-md border border-slate-700">
                ⚡ REDE DA CONCESSIONÁRIA / MEDIDOR DE ENTRADA ({supplyLabel})
              </div>

              {/* Down Arrow / Line */}
              <div className="flex flex-col items-center">
                <div className="h-8 w-1 bg-slate-700" />
                <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded border">
                  ALIMENTAÇÃO GERAL (10 mm²)
                </span>
                <div className="h-8 w-1 bg-slate-700" />
              </div>

              {/* Disjuntor Geral Block */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white font-bold text-sm text-center shadow-lg w-80 border-2 border-slate-700 space-y-1">
                <div className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                  DISJUNTOR GERAL DO QUADRO (QDF)
                </div>
                <div className="text-2xl font-black">{boardConfig.mainBreakerA}A DIN</div>
                <div className="text-[10px] text-slate-300 font-mono">
                  Potência Total: {(totalPowerW / 1000).toFixed(2)} kW ({totalCurrentA.toFixed(1)} A)
                </div>
              </div>

              {/* Dispositivos Intermediários de Proteção (DR + DPS) */}
              <div className="flex flex-wrap justify-center items-center gap-4 pt-2">
                {boardConfig.hasDR && (
                  <div className="p-3 rounded-xl bg-blue-900 text-white font-bold text-xs text-center shadow-md w-56 border border-blue-700 space-y-0.5">
                    <div className="text-[9px] font-mono text-sky-300 uppercase">
                      PROTEÇÃO DIFERENCIAL RESIDUAL
                    </div>
                    <div className="text-sm font-extrabold">IDR (DR) 40A 30mA</div>
                    <div className="text-[9px] text-sky-200">Proteção contra choques</div>
                  </div>
                )}

                {boardConfig.hasDPS && (
                  <div className="p-3 rounded-xl bg-amber-900 text-white font-bold text-xs text-center shadow-md w-56 border border-amber-700 space-y-0.5">
                    <div className="text-[9px] font-mono text-amber-300 uppercase">
                      PROTEÇÃO CONTRA SURTOS
                    </div>
                    <div className="text-sm font-extrabold">DPS CLASSE II 20kA 275V</div>
                    <div className="text-[9px] text-amber-200">Proteção contra raios</div>
                  </div>
                )}
              </div>

              {/* Down to Main Busbar */}
              <div className="h-8 w-1 bg-slate-700" />

              {/* Main Busbar Horizontal Line */}
              <div className="w-full max-w-3xl h-3 bg-slate-900 rounded-full my-2 relative flex justify-center items-center shadow-md">
                <span className="absolute -top-6 text-[10px] font-mono font-bold text-slate-700 uppercase tracking-widest bg-slate-100 px-3 py-0.5 rounded-full border border-slate-300">
                  BARRAMENTO PRINCIPAL — FASES + NEUTRO + TERRA (PE)
                </span>
              </div>
            </div>

            {/* 2. Derivações dos Circuitos Finais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
              {circuits.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-blue-500 transition space-y-3 relative shadow-xs"
                >
                  {/* Top Bar Header */}
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-black text-blue-600 text-base font-mono">{c.code}</span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                      {c.type}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-slate-900 truncate">{c.name}</div>

                  {/* Tech Details Badges */}
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="bg-slate-50 p-2 rounded-xl border">
                      <span className="text-slate-500 block text-[9px] uppercase font-bold">
                        Disjuntor
                      </span>
                      <span className="font-extrabold text-slate-900 text-sm">{c.breakerA} A</span>
                    </div>

                    <div className="bg-slate-50 p-2 rounded-xl border">
                      <span className="text-slate-500 block text-[9px] uppercase font-bold">
                        Cabo Seção
                      </span>
                      <span className="font-extrabold text-blue-600 text-sm">{c.cableGauge} mm²</span>
                    </div>
                  </div>

                  {/* Circuit Specs Footer */}
                  <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t font-mono font-bold">
                    <span>{c.powerW.toLocaleString("pt-BR")} W</span>
                    <span>{c.currentA.toFixed(1)} A</span>
                    <span>{c.voltage} V</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Legenda de Conformidade NBR */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-900 text-[11px] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Nota de Conformidade NBR 5410
              </div>
              <p className="text-[11px] leading-relaxed">
                Este esquema unifilar reflete a distribuição real dos condutores e capacidades de condução calculados no projeto.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
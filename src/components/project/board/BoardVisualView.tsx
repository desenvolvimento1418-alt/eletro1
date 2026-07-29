import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { AlertTriangle, ShieldAlert, Cpu, Layers, CheckCircle2 } from "lucide-react";
import { Circuit } from "@/lib/circuit-calculator";
import { calculateBoardOccupancy, BoardConfig } from "@/lib/board-calculator";

interface BoardVisualViewProps {
  circuits: Circuit[];
  boardConfig: BoardConfig;
  onUpdateConfig: (newConfig: Partial<BoardConfig>) => void;
}

export function BoardVisualView({
  circuits,
  boardConfig,
  onUpdateConfig,
}: BoardVisualViewProps) {
  const occupancy = calculateBoardOccupancy(circuits, boardConfig);

  const supplyLabel =
    boardConfig.supplyType === "trifasico"
      ? "Trifásico (3F + N + PE)"
      : boardConfig.supplyType === "bifasico"
      ? "Bifásico (2F + N + PE)"
      : "Monofásico (1F + N + PE)";

  return (
    <div className="space-y-6">
      {/* 1. Painel de Controle de Capacidade do Quadro */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2 border-2">
          <CardHeader className="pb-3 border-b bg-muted/30">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-primary" /> Configuração do Quadro de Distribuição (QDF)
              </span>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-secondary">
                {supplyLabel} · {boardConfig.voltage}V
              </span>
            </CardTitle>
            <CardDescription className="text-xs">
              Dimensionamento e capacidade de armazenamento de dispositivos no trilho DIN
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-bold">Capacidade do Gabinete</Label>
                <Select
                  value={String(boardConfig.enclosureModules)}
                  onValueChange={(v) => onUpdateConfig({ enclosureModules: Number(v) })}
                >
                  <SelectTrigger className="h-9 text-xs mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[12, 18, 24, 36, 48, 54, 72].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} Módulos DIN
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-bold">Disjuntor Geral</Label>
                <div className="h-9 px-3 rounded-md bg-slate-100 border flex items-center text-xs font-mono font-bold text-slate-800 mt-1">
                  {boardConfig.mainBreakerA}A DIN ({occupancy.mainBreakerModules} Mód)
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold">Espaço de Reserva</Label>
                <div className="h-9 px-3 rounded-md bg-slate-100 border flex items-center text-xs font-mono mt-1">
                  {occupancy.availableModules > 0 ? (
                    <span className="text-emerald-600 font-bold">+{occupancy.availableModules} vagos</span>
                  ) : (
                    <span className="text-destructive font-bold">0 vagos</span>
                  )}
                </div>
              </div>
            </div>

            {/* Warning Alert if capacity exceeded */}
            {occupancy.warningMessage && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 border font-medium ${
                  occupancy.isOverCapacity
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                {occupancy.isOverCapacity ? (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                )}
                <div className="leading-relaxed">{occupancy.warningMessage}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Meter Card */}
        <Card className="bg-primary/5 border-2 border-primary/20 flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-primary">
              <Layers className="h-4 w-4" /> Ocupação de Trilho DIN
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="flex justify-between items-end">
              <div>
                <span className="text-3xl font-black text-slate-900">
                  {occupancy.totalOccupiedModules}
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  {" "}/ {occupancy.enclosureModules} Módulos
                </span>
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  occupancy.isOverCapacity
                    ? "bg-red-500 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {Math.round((occupancy.totalOccupiedModules / occupancy.enclosureModules) * 100)}% Ocupado
              </span>
            </div>

            <Progress
              value={Math.min(
                100,
                Math.round((occupancy.totalOccupiedModules / occupancy.enclosureModules) * 100)
              )}
              className="h-2.5"
            />

            <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 pt-2 border-t border-slate-200">
              <div>
                • Entradas/Proteções: <b>{occupancy.mainBreakerModules + occupancy.drModules + occupancy.dpsModules} móds</b>
              </div>
              <div>
                • Disjuntores: <b>{occupancy.branchBreakersModules} móds</b>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2. REPRESENTAÇÃO GRÁFICA DO GABINETE DO QUADRO */}
      <div className="bg-slate-200 border-4 border-slate-400 p-5 rounded-3xl shadow-xl space-y-6">
        {/* Quadro Header / Tampa */}
        <div className="bg-slate-800 text-white px-4 py-3 rounded-2xl flex justify-between items-center shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="h-3.5 w-3.5 rounded-full bg-emerald-400 animate-pulse border border-emerald-600" />
            <span className="font-extrabold text-sm tracking-wider uppercase">
              QUADRO DE DISTRIBUIÇÃO PRINCIPAL (QDF)
            </span>
          </div>
          <div className="text-xs font-mono text-slate-300 bg-slate-700 px-3 py-1 rounded-full border border-slate-600">
            {occupancy.totalOccupiedModules}/{occupancy.enclosureModules} MÓDULOS
          </div>
        </div>

        {/* Barramentos Superior (Neutro e Terra) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Barramento Neutro (Azul) */}
          <div className="p-3 bg-sky-50 border-2 border-sky-300 rounded-xl flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-sky-500 text-white font-black text-xs flex items-center justify-center">
                N
              </span>
              <span className="text-xs font-extrabold text-sky-900 uppercase">
                Barramento de Neutro
              </span>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="h-2.5 w-2.5 rounded-full bg-sky-300 border border-sky-600 shadow-xs" />
              ))}
            </div>
          </div>

          {/* Barramento Terra PE (Verde) */}
          <div className="p-3 bg-emerald-50 border-2 border-emerald-300 rounded-xl flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-emerald-500 text-white font-black text-xs flex items-center justify-center">
                PE
              </span>
              <span className="text-xs font-extrabold text-emerald-900 uppercase">
                Barramento de Proteção (Terra)
              </span>
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="h-2.5 w-2.5 rounded-full bg-emerald-300 border border-emerald-600 shadow-xs" />
              ))}
            </div>
          </div>
        </div>

        {/* TRILHO DIN #1: Geral + DR + DPS */}
        <div className="p-4 bg-slate-300 border-2 border-slate-400 rounded-2xl space-y-2 shadow-inner">
          <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider block">
            TRILHO DIN 1 — DISPOSITIVOS DE ENTRADA E PROTEÇÃO GERAL
          </span>

          <div className="p-3 bg-slate-400 rounded-xl border-y-2 border-slate-500 flex items-center gap-3 overflow-x-auto min-h-[120px]">
            {/* Disjuntor Geral */}
            <div className="flex flex-col items-center select-none shrink-0">
              <div className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-black mb-1">
                10 mm²
              </div>
              <div className="bg-slate-900 text-white border-2 border-slate-700 p-2 rounded-xl text-center flex flex-col justify-between items-center shadow-lg w-20 h-28">
                <span className="text-[9px] font-mono text-amber-400 font-bold uppercase">
                  DJ GERAL
                </span>
                <span className="text-base font-black text-white">{boardConfig.mainBreakerA}A</span>
                <div className="w-full h-6 bg-slate-800 rounded flex items-center justify-center border border-slate-700">
                  <div className="w-2/3 h-1.5 bg-slate-600 rounded-xs" />
                </div>
                <span className="text-[8px] text-slate-400 font-mono">
                  {occupancy.mainBreakerModules}P DIN
                </span>
              </div>
              <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-black text-[10px] mt-1">
                DJ
              </div>
            </div>

            {/* DR / IDR */}
            {boardConfig.hasDR && (
              <div className="flex flex-col items-center select-none shrink-0">
                <div className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-black mb-1">
                  10 mm²
                </div>
                <div className="bg-blue-900 text-white border-2 border-blue-700 p-2 rounded-xl text-center flex flex-col justify-between items-center shadow-lg w-20 h-28">
                  <span className="text-[9px] font-mono text-sky-300 font-bold uppercase">
                    IDR (DR)
                  </span>
                  <div className="h-3.5 w-3.5 rounded bg-slate-400 border border-slate-600 text-[8px] font-black text-slate-800 flex items-center justify-center">
                    T
                  </div>
                  <span className="text-xs font-extrabold text-white">40A 30mA</span>
                  <div className="w-full h-6 bg-blue-950 rounded flex items-center justify-center border border-blue-800">
                    <div className="w-2/3 h-1.5 bg-sky-400 rounded-xs" />
                  </div>
                  <span className="text-[8px] text-sky-200 font-mono">2P IDR</span>
                </div>
                <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-black text-[10px] mt-1">
                  IDR
                </div>
              </div>
            )}

            {/* DPS */}
            {boardConfig.hasDPS && (
              <div className="flex flex-col items-center select-none shrink-0">
                <div className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-black mb-1">
                  10 mm²
                </div>
                <div className="bg-amber-900 text-white border-2 border-amber-700 p-2 rounded-xl text-center flex flex-col justify-between items-center shadow-lg w-20 h-28">
                  <span className="text-[9px] font-mono text-amber-300 font-bold uppercase">
                    DPS
                  </span>
                  <span className="text-xs font-bold text-white">20kA 275V</span>
                  <div className="w-full h-6 bg-amber-950 rounded flex items-center justify-center border border-amber-800">
                    <div className="w-2/3 h-1.5 bg-amber-400 rounded-xs" />
                  </div>
                  <span className="text-[8px] text-amber-200 font-mono">Classe II</span>
                </div>
                <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-black text-[10px] mt-1">
                  DPS
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TRILHO DIN #2: Disjuntores dos Circuitos */}
        <div className="p-4 bg-slate-300 border-2 border-slate-400 rounded-2xl space-y-2 shadow-inner">
          <div className="flex justify-between items-center text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
            <span>TRILHO DIN 2 — CIRCUITOS DERIVADOS ({circuits.length})</span>
            <span>{occupancy.branchBreakersModules} MÓDULOS OCUPADOS</span>
          </div>

          <div className="p-3 bg-slate-400 rounded-xl border-y-2 border-slate-500 flex items-center gap-2.5 overflow-x-auto min-h-[130px]">
            {circuits.map((c, idx) => (
              <div key={c.id} className="flex flex-col items-center select-none shrink-0">
                {/* Cabo badge */}
                <div className="px-2 py-0.5 rounded bg-red-500 text-white text-[10px] font-black mb-1 shadow-xs">
                  {c.cableGauge} mm²
                </div>

                {/* Disjuntor Module */}
                <div className="bg-white border-2 border-slate-300 rounded-xl p-1.5 flex flex-col justify-between items-center shadow-md w-12 h-28">
                  <div className="h-2 w-2 rounded-full bg-slate-400 border border-slate-500" />

                  <span className="text-[10px] font-black text-slate-800 font-mono">
                    {c.breakerA}A
                  </span>

                  <div className="w-full h-7 bg-slate-800 rounded flex items-center justify-center shadow-inner">
                    <div className="w-2/3 h-1.5 bg-slate-500 rounded-xs" />
                  </div>

                  <div className="h-2 w-2 rounded-full bg-slate-400 border border-slate-500" />
                </div>

                {/* Corrente badge */}
                <div className="px-2 py-0.5 rounded bg-emerald-500 text-white font-extrabold text-[10px] mt-1 min-w-[36px] text-center shadow-xs">
                  {c.breakerA}A
                </div>

                {/* Circuito Badge */}
                <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 font-black text-[11px] mt-1 min-w-[28px] text-center shadow-xs">
                  {idx + 1}
                </div>
              </div>
            ))}

            {/* Módulos Vagos / Livres */}
            {occupancy.availableModules > 0 &&
              Array.from({ length: Math.min(8, occupancy.availableModules) }).map((_, idx) => (
                <div key={`vago-${idx}`} className="flex flex-col items-center select-none shrink-0 opacity-50">
                  <div className="text-[9px] font-mono font-bold text-slate-600 mb-1">RESERVA</div>
                  <div className="border-2 border-dashed border-slate-500 bg-slate-300/60 rounded-xl p-2 flex flex-col items-center justify-center w-12 h-28 text-[9px] font-mono text-slate-600">
                    VAGO
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Rodapé da Placa */}
        <div className="p-3 bg-slate-800 text-slate-200 rounded-xl text-xs flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span className="font-semibold">Quadro dimensionado em conformidade com NBR 5410</span>
          </div>
          <span className="font-mono text-amber-400 font-bold">
            Status: {occupancy.isOverCapacity ? "ALERTA DE CAPACIDADE" : "ADEQUADO"}
          </span>
        </div>
      </div>
    </div>
  );
}
import { Circuit } from "@/lib/circuit-calculator";
import { BoardConfig } from "@/lib/board-calculator";

interface BreakersDiagramViewProps {
  circuits: Circuit[];
  boardConfig: BoardConfig;
  projectName?: string;
}

export function BreakersDiagramView({ circuits, boardConfig, projectName }: BreakersDiagramViewProps) {
  // Dividir os dispositivos em grupos de até 6 por fileira para simular os trilhos DIN
  const mainDevices = [
    {
      id: "dj-geral",
      code: "DJ",
      name: "Disjuntor Geral",
      cableGauge: "10 mm²",
      breakerA: `${boardConfig.mainBreakerA}A`,
      poles: boardConfig.supplyType === "monofasico" ? 1 : 2,
      isDR: false,
    },
    ...(boardConfig.hasDR
      ? [
          {
            id: "idr-geral",
            code: "IDR",
            name: "Interruptor Diferencial Residual",
            cableGauge: "10 mm²",
            breakerA: "80A/30mA",
            poles: 2,
            isDR: true,
          },
        ]
      : []),
  ];

  const branchDevices = circuits.map((c, idx) => ({
    id: c.id,
    code: String(idx + 1),
    circuitCode: c.code,
    name: c.name,
    cableGauge: `${c.cableGauge} mm²`,
    breakerA: `${c.breakerA}A`,
    poles: c.phase === "RS" || c.phase === "RT" || c.phase === "ST" ? 2 : 1,
    isDR: false,
  }));

  const allDevices = [...mainDevices, ...branchDevices];

  // Agrupar em fileiras de 6 itens por linha
  const ITEMS_PER_ROW = 6;
  type DeviceItem = (typeof allDevices)[number];
  const deviceRows: DeviceItem[][] = [];
  for (let i = 0; i < allDevices.length; i += ITEMS_PER_ROW) {
    deviceRows.push(allDevices.slice(i, i + ITEMS_PER_ROW));
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-xs border space-y-8 print:p-0 print:border-none print:shadow-none">
      {/* Título Oficial do Diagrama */}
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Diagrama de Disjuntores</h1>
        <p className="text-sm font-semibold text-slate-500">{projectName || "Projeto Elétrico"}</p>
      </div>

      {/* Renderização das Fileiras de Disjuntores */}
      <div className="space-y-10">
        {deviceRows.map((row, rowIdx) => (
          <div key={rowIdx} className="flex flex-wrap justify-center items-end gap-3 sm:gap-6 py-2">
            {row.map((dev) => {
              const isTwoPoles = dev.poles === 2;

              return (
                <div key={dev.id} className="flex flex-col items-center space-y-2 select-none min-w-[70px]">
                  {/* 1. Badge Superior Vermelho - Bitola do Cabo */}
                  <div className="px-2 py-0.5 rounded-md bg-red-500 text-white font-extrabold text-[11px] shadow-xs tracking-tight">
                    {dev.cableGauge}
                  </div>

                  {/* 2. Ilustração Gráfica do Disjuntor DIN / IDR */}
                  <div
                    className={`bg-gradient-to-b from-slate-100 to-slate-200 border-2 border-slate-300 rounded-lg p-1.5 flex flex-col justify-between items-center shadow-md ${
                      isTwoPoles ? "w-20 h-36" : "w-11 h-36"
                    }`}
                  >
                    {/* Top Terminals / Screws */}
                    <div className="w-full flex justify-around">
                      <div className="h-3.5 w-3.5 rounded-full bg-slate-300 border border-slate-400 flex items-center justify-center">
                        <div className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                      </div>
                      {isTwoPoles && (
                        <div className="h-3.5 w-3.5 rounded-full bg-slate-300 border border-slate-400 flex items-center justify-center">
                          <div className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                        </div>
                      )}
                    </div>

                    {/* DR Button Test + LED status if IDR */}
                    {dev.isDR ? (
                      <div className="w-full flex justify-around items-center my-1 px-1">
                        <div className="h-4 w-4 rounded-md bg-slate-400 border border-slate-600 flex items-center justify-center text-[9px] font-black text-slate-800 shadow-xs">
                          T
                        </div>
                        <div className="h-2 w-2 rounded-full bg-emerald-500 border border-emerald-700" />
                      </div>
                    ) : (
                      <div className="h-2" />
                    )}

                    {/* Middle Black Switch Handle */}
                    <div className="my-auto w-full px-0.5 flex justify-center">
                      <div className="w-full h-8 bg-slate-800 rounded-sm border border-slate-900 shadow-inner flex items-center justify-center">
                        <div className="w-3/4 h-2 bg-slate-600 rounded-xs" />
                      </div>
                    </div>

                    {/* Bottom Terminals / Screws */}
                    <div className="w-full flex justify-around">
                      <div className="h-3.5 w-3.5 rounded-full bg-slate-300 border border-slate-400 flex items-center justify-center">
                        <div className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                      </div>
                      {isTwoPoles && (
                        <div className="h-3.5 w-3.5 rounded-full bg-slate-300 border border-slate-400 flex items-center justify-center">
                          <div className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Badge Inferior Verde - Corrente / Amperagem */}
                  <div className="px-2.5 py-0.5 rounded-md bg-emerald-500 text-white font-extrabold text-[11px] shadow-xs tracking-tight min-w-[45px] text-center">
                    {dev.breakerA}
                  </div>

                  {/* 4. Badge Inferior Amarelo - Identificação do Circuito */}
                  <div className="px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-900 font-black text-xs shadow-xs min-w-[32px] text-center">
                    {dev.code}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* 5. Tabela de Legenda dos Circuitos */}
      <div className="space-y-3 pt-6 border-t border-slate-200">
        <h2 className="text-lg font-bold text-slate-900">Legenda dos Circuitos</h2>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-extrabold border-b border-slate-200">
                <th className="py-2.5 px-3 text-center w-12">Nº</th>
                <th className="py-2.5 px-3 text-center w-16">Circuito</th>
                <th className="py-2.5 px-3 text-left">Descrição</th>
                <th className="py-2.5 px-3 text-center">Tipo</th>
                <th className="py-2.5 px-3 text-center">Tensão</th>
                <th className="py-2.5 px-3 text-right">Potência</th>
                <th className="py-2.5 px-3 text-center">Cabo</th>
                <th className="py-2.5 px-3 text-center">Disjuntor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {circuits.map((c, idx) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2 px-3 text-center font-bold text-slate-500">{idx + 1}</td>
                  <td className="py-2 px-3 text-center font-bold text-slate-900">{c.code}</td>
                  <td className="py-2 px-3 font-semibold text-slate-800">{c.name}</td>
                  <td className="py-2 px-3 text-center">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-medium text-[10px] text-slate-700 uppercase">
                      {c.type}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center font-medium">{c.voltage}V</td>
                  <td className="py-2 px-3 text-right font-mono font-bold">
                    {c.powerW.toLocaleString("pt-BR")} VA
                  </td>
                  <td className="py-2 px-3 text-center font-bold text-slate-900">{c.cableGauge} mm²</td>
                  <td className="py-2 px-3 text-center font-extrabold text-slate-900">{c.breakerA}A</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
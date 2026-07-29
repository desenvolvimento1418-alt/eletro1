import { Plus, Minus, Lightbulb, Plug, Zap } from "lucide-react";

interface RoomSummaryCardsProps {
  lightQty: number;
  lightVA: number;
  minLightVA: number;
  minLightPts: number;
  onIncreaseLight: () => void;
  onDecreaseLight: () => void;
  tugVA: number;
  tugQtyA: number;
  totalModulesA?: number;
  voltageA: string;
  onIncreaseTugA: () => void;
  onDecreaseTugA: () => void;
  onSetVoltageA: (v: string) => void;
  showGroupB: boolean;
  onToggleGroupB: () => void;
  tugQtyB: number;
  voltageB: string;
  onIncreaseTugB: () => void;
  onDecreaseTugB: () => void;
  onSetVoltageB: (v: string) => void;
  equipVA: number;
  equipCount: number;
  totalOutletSets: number;
  totalOutletModules: number;
}

export function RoomSummaryCards({
  lightQty,
  lightVA,
  minLightVA,
  minLightPts,
  onIncreaseLight,
  onDecreaseLight,
  tugVA,
  tugQtyA,
  voltageA,
  onIncreaseTugA,
  onDecreaseTugA,
  onSetVoltageA,
  showGroupB,
  onToggleGroupB,
  tugQtyB,
  voltageB,
  onIncreaseTugB,
  onDecreaseTugB,
  onSetVoltageB,
  equipVA,
  equipCount,
  totalOutletSets,
  totalOutletModules,
}: RoomSummaryCardsProps) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
      {/* 1. Iluminação Card */}
      <div className="p-2.5 sm:p-3 rounded-3xl bg-amber-50/60 border border-amber-200/70 flex flex-col justify-between space-y-2">
        <div className="flex items-center justify-center text-amber-500 pt-1">
          <Lightbulb className="h-4 w-4 fill-amber-400" />
        </div>
        <div className="flex items-center justify-center gap-1.5 py-0.5">
          <button
            onClick={onDecreaseLight}
            className="h-5 w-5 rounded-full bg-white border border-amber-300 text-amber-700 flex items-center justify-center text-xs font-bold shadow-xs hover:bg-amber-100 cursor-pointer"
          >
            <Minus className="h-2.5 w-2.5 stroke-[3]" />
          </button>
          <span className="font-bold text-slate-800 text-xs flex items-center gap-0.5">
            {lightQty} 💡
          </span>
          <button
            onClick={onIncreaseLight}
            className="h-5 w-5 rounded-full bg-white border border-amber-300 text-amber-700 flex items-center justify-center text-xs font-bold shadow-xs hover:bg-amber-100 cursor-pointer"
          >
            <Plus className="h-2.5 w-2.5 stroke-[3]" />
          </button>
        </div>
        <div>
          <span className="font-black text-slate-900 text-base block">{lightVA} VA</span>
          <span className="text-[9px] text-amber-700 font-semibold block leading-tight">
            Mín. NBR: {minLightVA} VA ({minLightPts} pts)
          </span>
        </div>
      </div>

      {/* 2. Tomadas Card */}
      <div className="p-2.5 sm:p-3 rounded-3xl bg-blue-50/60 border border-blue-200/70 flex flex-col justify-between space-y-1.5">
        <div className="flex items-center justify-center text-blue-500 pt-1">
          <Plug className="h-4 w-4" />
        </div>
        <div>
          <span className="text-[11px] font-bold text-slate-700 block">
            {totalOutletSets} conjunto(s)
          </span>
          <span className="text-[9px] text-blue-700 font-semibold block">
            ({totalOutletModules} módulo(s))
          </span>
        </div>
        <span className="font-black text-slate-900 text-base block">{tugVA} VA</span>

        {/* Group A */}
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[11px] px-1">
            <span className="font-bold text-blue-700">A</span>
            <div className="flex items-center gap-1">
              <button
                onClick={onDecreaseTugA}
                className="h-4 w-4 rounded-full bg-white border border-blue-300 text-blue-700 flex items-center justify-center text-[10px] font-bold cursor-pointer"
              >
                -
              </button>
              <span className="font-bold text-slate-800 text-[11px]">{tugQtyA}</span>
              <button
                onClick={onIncreaseTugA}
                className="h-4 w-4 rounded-full bg-white border border-blue-300 text-blue-700 flex items-center justify-center text-[10px] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
          <div className="flex justify-center gap-1">
            <button
              onClick={() => onSetVoltageA("127")}
              className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
                voltageA === "127" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-600 border"
              }`}
            >
              127V
            </button>
            <button
              onClick={() => onSetVoltageA("220")}
              className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
                voltageA === "220" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-600 border"
              }`}
            >
              220V
            </button>
          </div>
        </div>

        {/* Group B */}
        {showGroupB && (
          <div className="space-y-1 pt-1 border-t border-blue-200/60">
            <div className="flex items-center justify-between text-[11px] px-1">
              <span className="font-bold text-blue-700">B</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={onDecreaseTugB}
                  className="h-4 w-4 rounded-full bg-white border border-blue-300 text-blue-700 flex items-center justify-center text-[10px] font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold text-slate-800 text-[11px]">{tugQtyB}</span>
                <button
                  onClick={onIncreaseTugB}
                  className="h-4 w-4 rounded-full bg-white border border-blue-300 text-blue-700 flex items-center justify-center text-[10px] font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex justify-center gap-1">
              <button
                onClick={() => onSetVoltageB("127")}
                className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
                  voltageB === "127" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-600 border"
                }`}
              >
                127V
              </button>
              <button
                onClick={() => onSetVoltageB("220")}
                className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
                  voltageB === "220" ? "bg-blue-600 text-white shadow-xs" : "bg-white text-slate-600 border"
                }`}
              >
                220V
              </button>
            </div>
          </div>
        )}

        <button
          onClick={onToggleGroupB}
          className="text-[9px] text-blue-600 underline font-semibold block cursor-pointer pt-0.5 hover:text-blue-800"
        >
          {showGroupB ? "Usar tensão única" : "Tensões diferentes?"}
        </button>
      </div>

      {/* 3. Equipamentos Card */}
      <div className="p-2.5 sm:p-3 rounded-3xl bg-orange-50/60 border border-orange-200/70 flex flex-col justify-between space-y-1">
        <div className="flex items-center justify-center text-orange-500 pt-1">
          <Zap className="h-4 w-4 fill-orange-400" />
        </div>
        <span className="text-[11px] font-bold text-slate-600 block">Equip.</span>
        <span className="font-black text-slate-900 text-base block">{equipVA} VA</span>
        <span className="text-[9px] text-orange-600 font-medium block">
          {equipCount} aparelho(s)
        </span>
      </div>
    </div>
  );
}
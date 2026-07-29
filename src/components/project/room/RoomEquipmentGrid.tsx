import { ChevronDown, ChevronUp, Minus } from "lucide-react";

export type EquipmentItem = {
  type: string;
  name: string;
  powerW: number;
  icon: string;
};

interface RoomEquipmentGridProps {
  equipmentList: EquipmentItem[];
  roomPoints: any[];
  showMoreEquip: boolean;
  onToggleMoreEquip: () => void;
  onToggleEquipment: (eq: EquipmentItem) => void;
}

export function RoomEquipmentGrid({
  equipmentList,
  roomPoints,
  showMoreEquip,
  onToggleMoreEquip,
  onToggleEquipment,
}: RoomEquipmentGridProps) {
  const visibleEquipment = showMoreEquip ? equipmentList : equipmentList.slice(0, 4);

  return (
    <div className="space-y-2 pt-2">
      <span className="text-xs font-bold text-slate-700 block">Toque para adicionar equipamentos:</span>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {visibleEquipment.map((eq) => {
          const activePt = roomPoints.find((pt) => pt.point_type === eq.type);
          const isActive = !!activePt;

          return (
            <div
              key={eq.type}
              onClick={() => onToggleEquipment(eq)}
              className={`relative p-2.5 rounded-2xl border text-center cursor-pointer transition select-none flex flex-col items-center justify-center space-y-1 min-h-[90px] ${
                isActive
                  ? "bg-white border-blue-500 ring-2 ring-blue-500/80 shadow-md"
                  : "bg-white border-slate-200/80 hover:bg-slate-50"
              }`}
            >
              {isActive && (
                <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                  {activePt.quantity || 1}
                </span>
              )}

              <span className="text-2xl leading-none">{eq.icon}</span>
              <span className="text-[11px] font-bold text-slate-800 leading-snug block truncate w-full px-0.5">
                {eq.name}
              </span>
              <span className="text-[9px] text-slate-400 font-medium block">
                {(activePt?.power_w ?? eq.powerW).toLocaleString("pt-BR")}W
              </span>

              {isActive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleEquipment(eq);
                  }}
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-red-500 text-white flex items-center justify-center shadow-xs hover:bg-red-600 cursor-pointer"
                >
                  <Minus className="h-2.5 w-2.5 stroke-[3]" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleMoreEquip}
        className="text-xs text-slate-500 font-bold hover:text-slate-800 flex items-center justify-center gap-1 w-full pt-1 cursor-pointer"
      >
        {showMoreEquip ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {showMoreEquip ? "Menos equipamentos" : `Mais equipamentos (${equipmentList.length - 4})`}
      </button>
    </div>
  );
}
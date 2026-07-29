import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Wrench, Trash2 } from "lucide-react";
import { isPointDedicated } from "@/lib/circuit-calculator";

interface RoomEquipmentConfigListProps {
  roomName: string;
  equipPoints: any[];
  onUpdatePoint?: (pid: string, patch: any) => void;
  onDeletePoint: (id: string) => void;
}

export function RoomEquipmentConfigList({
  roomName,
  equipPoints,
  onUpdatePoint,
  onDeletePoint,
}: RoomEquipmentConfigListProps) {
  if (equipPoints.length === 0) return null;

  return (
    <div className="p-3 bg-slate-50/90 border border-slate-200/90 rounded-2xl space-y-3 text-xs shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
        <span className="font-extrabold text-slate-800 text-xs flex items-center gap-1.5">
          <Wrench className="h-4 w-4 text-blue-600" />
          Parâmetros dos Equipamentos em {roomName}
        </span>
        <span className="text-[10px] text-slate-500 font-semibold">
          {equipPoints.length} equipamento(s)
        </span>
      </div>

      {equipPoints.map((pt) => {
        const pW = Number(pt.power_w || 0);
        const v = Number(pt.voltage || 127);
        const currentA = v > 0 ? (pW / (v * 0.92)).toFixed(1) : "0";
        const dedicated = isPointDedicated(pt);

        return (
          <div
            key={pt.id}
            className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-2.5 shadow-xs hover:border-blue-400 transition"
          >
            {/* Top Row: Name, Power Input & Calculated Current */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1 min-w-[120px]">
                ⚡ {pt.name || pt.point_type.toUpperCase()}
              </span>

              <div className="flex items-center gap-2 shrink-0">
                {/* Power Input */}
                <div className="flex items-center gap-1">
                  <label className="text-[10px] text-slate-500 font-medium">Potência:</label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={pt.power_w ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (onUpdatePoint) {
                          onUpdatePoint(pt.id, { power_w: val ? Number(val) : 0 });
                        }
                      }}
                      className="h-7 w-20 text-xs font-bold text-right pr-5 py-0 bg-slate-50"
                      placeholder="W"
                    />
                    <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold">
                      W
                    </span>
                  </div>
                </div>

                {/* Calculated Current Badge */}
                <div className="px-2 py-1 bg-blue-50 border border-blue-200 rounded-md text-[11px] font-mono font-bold text-blue-700 shrink-0">
                  {currentA} A
                </div>

                <button
                  type="button"
                  onClick={() => onDeletePoint(pt.id)}
                  className="text-slate-400 hover:text-red-600 transition cursor-pointer"
                  title="Remover equipamento"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Second Row: Voltage Selection & Dedicated Circuit Toggle */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 flex-wrap">
              {/* Voltage Buttons */}
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-semibold text-slate-500 mr-1">Tensão:</span>
                {["127", "220", "380"].map((vOpt) => {
                  const isSelected = String(pt.voltage || "127") === vOpt;
                  return (
                    <button
                      key={vOpt}
                      type="button"
                      onClick={() => onUpdatePoint && onUpdatePoint(pt.id, { voltage: vOpt })}
                      className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 border text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {vOpt}V
                    </button>
                  );
                })}
              </div>

              {/* Circuito Independente / Dedicado Toggle Checkbox */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200/80">
                <Checkbox
                  id={`ded-${pt.id}`}
                  checked={dedicated}
                  onCheckedChange={(checked) => {
                    if (onUpdatePoint) {
                      onUpdatePoint(pt.id, { notes: checked ? "dedicated" : "shared" });
                    }
                  }}
                  className="mt-0.5"
                />
                <label
                  htmlFor={`ded-${pt.id}`}
                  className="text-[11px] text-slate-800 font-bold cursor-pointer select-none"
                >
                  Circuito independente{" "}
                  <span className="text-[9px] text-slate-500 font-normal">
                    ({dedicated ? "Exclusivo no QDF" : "Agrupado TUG"})
                  </span>
                </label>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
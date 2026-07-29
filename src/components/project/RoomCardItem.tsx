import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Pencil, Trash2, Plus, Wrench } from "lucide-react";
import { toast } from "sonner";
import { getOutletModuleMultiplier } from "@/lib/format";

import { RoomSummaryCards } from "@/components/project/room/RoomSummaryCards";
import { RoomEquipmentGrid, EquipmentItem } from "@/components/project/room/RoomEquipmentGrid";
import { RoomEquipmentConfigList } from "@/components/project/room/RoomEquipmentConfigList";
import { RoomCustomEquipmentForm } from "@/components/project/room/RoomCustomEquipmentForm";

interface RoomCardItemProps {
  room: any;
  points: any[];
  onUpdateRoom?: (id: string, data: any) => void;
  onDeleteRoom: (id: string) => void;
  onAddPoint: (roomId: string, data: { point_type: string; quantity: number; name: string; power_w: string; voltage?: string; notes?: string }) => void;
  onUpdatePoint?: (pid: string, patch: any) => void;
  onDeletePoint: (id: string) => void;
  onOpenEditRoom: (room: any) => void;
}

function getRoomEmoji(name: string) {
  const n = (name || "").toLowerCase();
  if (n.includes("quarto") || n.includes("suíte") || n.includes("dormitório") || n.includes("infantil")) return "🛏️";
  if (n.includes("cozinha") || n.includes("copa")) return "🍳";
  if (n.includes("banheiro") || n.includes("lavabo")) return "🚿";
  if (n.includes("sala") || n.includes("estar") || n.includes("jantar") || n.includes("jogos")) return "🛋️";
  if (n.includes("serviço") || n.includes("lavanderia")) return "🧺";
  if (n.includes("garagem") || n.includes("varanda") || n.includes("sacada") || n.includes("gourmet")) return "🚗";
  if (n.includes("escritório") || n.includes("office") || n.includes("atelier")) return "🖥️";
  if (n.includes("jardim") || n.includes("externa")) return "🌳";
  if (n.includes("hall") || n.includes("corredor")) return "🚪";
  if (n.includes("despensa") || n.includes("depósito") || n.includes("closet")) return "📦";
  return "🏠";
}

export const ALL_EQUIPMENT: EquipmentItem[] = [
  { type: "ar_condicionado", name: "Ar Condicionado", powerW: 1400, icon: "❄️" },
  { type: "tv", name: "Smart TV", powerW: 160, icon: "📺" },
  { type: "computador", name: "Computador", powerW: 400, icon: "💻" },
  { type: "ventilador", name: "Ventilador", powerW: 150, icon: "🌬️" },
  { type: "chuveiro", name: "Chuveiro Elétrico", powerW: 5500, icon: "🚿" },
  { type: "microondas", name: "Micro-ondas", powerW: 1400, icon: "📡" },
  { type: "forno", name: "Forno Elétrico", powerW: 2000, icon: "🔥" },
  { type: "maquina_lavar", name: "Máquina de Lavar", powerW: 1500, icon: "🎽" },
  { type: "secadora", name: "Secadora", powerW: 3000, icon: "🌀" },
  { type: "lava_louca", name: "Lava-louças", powerW: 1500, icon: "🍽️" },
  { type: "freezer", name: "Freezer", powerW: 300, icon: "🧊" },
  { type: "aquecedor", name: "Aquecedor de Água", powerW: 4000, icon: "♨️" },
  { type: "bomba_agua", name: "Bomba d'água", powerW: 750, icon: "💧" },
  { type: "ferro_passar", name: "Ferro de Passar", powerW: 1200, icon: "👔" },
  { type: "torneira_eletrica", name: "Torneira Elétrica", powerW: 3400, icon: "🚰" },
  { type: "cafeteira", name: "Cafeteira", powerW: 600, icon: "☕" },
  { type: "geladeira", name: "Geladeira", powerW: 350, icon: "🧊" },
  { type: "portao", name: "Portão Elétrico", powerW: 400, icon: "🚗" },
  { type: "impressora", name: "Impressora", powerW: 300, icon: "🖨️" },
];

export function RoomCardItem({
  room,
  points,
  onDeleteRoom,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
  onOpenEditRoom,
}: RoomCardItemProps) {
  const [expanded, setExpanded] = useState(true);
  const [showMoreEquip, setShowMoreEquip] = useState(true);
  const [showGroupB, setShowGroupB] = useState(false);

  // Custom inline form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPower, setCustomPower] = useState("");

  const roomPoints = points.filter((pt) => pt.room_id === room.id);

  // 1. Lighting Points
  const lightPoints = roomPoints.filter((pt) =>
    ["iluminacao", "luminaria", "spot"].includes(pt.point_type)
  );
  const lightPt = lightPoints[0];
  const lightQty = lightPoints.reduce((sum, pt) => sum + (pt.quantity || 1), 0);
  const lightVA = lightPoints.reduce((sum, pt) => sum + (pt.power_w || 100) * (pt.quantity || 1), 0);

  // 2. Outlet (TUG) Points
  const tugPoints = roomPoints.filter((pt) =>
    ["tug", "tomada_simples", "tomada_dupla", "tomada_tripla", "tomada_quadrupla", "interruptor_simples", "interruptor_paralelo"].includes(pt.point_type)
  );
  const tugPtA = tugPoints[0];
  const tugPtB = tugPoints[1];

  const tugQtyA = tugPtA ? Number(tugPtA.quantity || 1) : 0;
  const tugQtyB = tugPtB ? Number(tugPtB.quantity || 0) : 0;

  const totalOutletSets = tugPoints.reduce((sum, pt) => sum + Number(pt.quantity || 1), 0);
  const totalOutletModules = tugPoints.reduce((sum, pt) => {
    const q = Number(pt.quantity || 1);
    const mult = getOutletModuleMultiplier(pt.point_type);
    return sum + q * mult;
  }, 0);

  const tugVA = tugPoints.reduce((sum, pt) => sum + (pt.power_w || 100) * (pt.quantity || 1), 0);

  // 3. Equipment Points
  const equipPoints = roomPoints.filter(
    (pt) => !["iluminacao", "luminaria", "spot", "tug", "tomada_simples", "tomada_dupla", "tomada_tripla", "tomada_quadrupla"].includes(pt.point_type)
  );
  const equipVA = equipPoints.reduce((sum, pt) => sum + (pt.power_w || 0) * (pt.quantity || 1), 0);

  const totalRoomVA = (lightVA || 0) + (tugVA || 0) + (equipVA || 0);

  // NBR 5410 Minimums
  const area = Number(room.area || 9);
  let minLightVA = 100;
  if (area > 6) {
    minLightVA += Math.floor((area - 6) / 4) * 60;
  }
  const minLightPts = Math.max(1, Math.ceil(area / 12));

  // Handlers
  const handleIncreaseLight = () => {
    if (lightPt && onUpdatePoint) {
      onUpdatePoint(lightPt.id, { quantity: Number(lightPt.quantity || 1) + 1 });
    } else {
      onAddPoint(room.id, {
        point_type: "iluminacao",
        quantity: 1,
        name: `Iluminação (${room.name})`,
        power_w: "100",
      });
    }
  };

  const handleDecreaseLight = () => {
    if (!lightPt) return;
    const currentQ = Number(lightPt.quantity || 1);
    if (currentQ > 1 && onUpdatePoint) {
      onUpdatePoint(lightPt.id, { quantity: currentQ - 1 });
    } else {
      onDeletePoint(lightPt.id);
    }
  };

  const handleIncreaseTugA = () => {
    if (tugPtA && onUpdatePoint) {
      onUpdatePoint(tugPtA.id, { quantity: Number(tugPtA.quantity || 1) + 1 });
    } else {
      const lowerName = room.name.toLowerCase();
      const isKitchenOrService =
        lowerName.includes("cozinha") ||
        lowerName.includes("serviço") ||
        lowerName.includes("lavanderia") ||
        lowerName.includes("copa");

      onAddPoint(room.id, {
        point_type: "tug",
        quantity: 1,
        name: `Tomada (${room.name})`,
        power_w: isKitchenOrService ? "600" : "100",
        voltage: "127",
      });
    }
  };

  const handleDecreaseTugA = () => {
    if (!tugPtA) return;
    const currentQ = Number(tugPtA.quantity || 1);
    if (currentQ > 1 && onUpdatePoint) {
      onUpdatePoint(tugPtA.id, { quantity: currentQ - 1 });
    } else {
      onDeletePoint(tugPtA.id);
    }
  };

  const handleIncreaseTugB = () => {
    if (tugPtB && onUpdatePoint) {
      onUpdatePoint(tugPtB.id, { quantity: Number(tugPtB.quantity || 0) + 1 });
    } else {
      onAddPoint(room.id, {
        point_type: "tug",
        quantity: 1,
        name: `Tomada Grupo B (${room.name})`,
        power_w: "100",
        voltage: "220",
      });
    }
  };

  const handleDecreaseTugB = () => {
    if (!tugPtB) return;
    const currentQ = Number(tugPtB.quantity || 0);
    if (currentQ > 1 && onUpdatePoint) {
      onUpdatePoint(tugPtB.id, { quantity: currentQ - 1 });
    } else {
      onDeletePoint(tugPtB.id);
    }
  };

  const handleToggleEquipment = (eq: EquipmentItem) => {
    const existing = roomPoints.find((pt) => pt.point_type === eq.type);
    if (existing) {
      onDeletePoint(existing.id);
      toast.info(`${eq.name} removido de ${room.name}`);
    } else {
      const defaultVoltage = eq.type === "chuveiro" || eq.type === "ar_condicionado" ? "220" : "127";
      const isHeavy = ["chuveiro", "ar_condicionado", "cooktop", "forno", "aquecedor"].includes(eq.type) || eq.powerW >= 1500;
      onAddPoint(room.id, {
        point_type: eq.type,
        quantity: 1,
        name: eq.name,
        power_w: String(eq.powerW),
        voltage: defaultVoltage,
        notes: isHeavy ? "dedicated" : "shared",
      });
      toast.success(`${eq.name} adicionado a ${room.name}`);
    }
  };

  const handleAddCustomEquip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return toast.error("Informe o nome do equipamento.");
    const pW = Number(customPower) || 100;
    const isHeavy = pW >= 1500;
    onAddPoint(room.id, {
      point_type: "outro",
      quantity: 1,
      name: customName.trim(),
      power_w: String(pW),
      voltage: "127",
      notes: isHeavy ? "dedicated" : "shared",
    });
    toast.success(`"${customName}" adicionado ao cômodo.`);
    setCustomName("");
    setCustomPower("");
    setShowCustomForm(false);
  };

  return (
    <Card className="rounded-3xl border-slate-200/90 shadow-sm overflow-hidden bg-white my-3">
      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* Room Card Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-red-100 flex items-center justify-center text-2xl shrink-0 shadow-xs">
              {getRoomEmoji(room.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-slate-900 text-lg truncate">{room.name}</h3>
                <button
                  onClick={() => onOpenEditRoom(room)}
                  className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  title="Editar cômodo"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-400 font-medium truncate">
                {area}m² • {totalOutletSets} conjunto(s) ({totalOutletModules} móds.) • {room.distance || 8}m do QD
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3.5 py-1 bg-slate-100 rounded-full font-extrabold text-slate-900 text-xs tracking-tight">
              {totalRoomVA.toLocaleString("pt-BR")} VA
            </span>
            <button
              onClick={() => setExpanded(!expanded)}
              className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="space-y-4 pt-1">
            {/* 1. Summary Cards */}
            <RoomSummaryCards
              lightQty={lightQty}
              lightVA={lightVA}
              minLightVA={minLightVA}
              minLightPts={minLightPts}
              onIncreaseLight={handleIncreaseLight}
              onDecreaseLight={handleDecreaseLight}
              tugVA={tugVA}
              tugQtyA={tugQtyA}
              voltageA={tugPtA?.voltage || "127"}
              onIncreaseTugA={handleIncreaseTugA}
              onDecreaseTugA={handleDecreaseTugA}
              onSetVoltageA={(v) => tugPtA && onUpdatePoint && onUpdatePoint(tugPtA.id, { voltage: v })}
              showGroupB={showGroupB}
              onToggleGroupB={() => setShowGroupB(!showGroupB)}
              tugQtyB={tugQtyB}
              voltageB={tugPtB?.voltage || "220"}
              onIncreaseTugB={handleIncreaseTugB}
              onDecreaseTugB={handleDecreaseTugB}
              onSetVoltageB={(v) => tugPtB && onUpdatePoint && onUpdatePoint(tugPtB.id, { voltage: v })}
              equipVA={equipVA}
              equipCount={equipPoints.length}
              totalOutletSets={totalOutletSets}
              totalOutletModules={totalOutletModules}
            />

            {/* 2. Quick Equipment Grid */}
            <RoomEquipmentGrid
              equipmentList={ALL_EQUIPMENT}
              roomPoints={roomPoints}
              showMoreEquip={showMoreEquip}
              onToggleMoreEquip={() => setShowMoreEquip(!showMoreEquip)}
              onToggleEquipment={handleToggleEquipment}
            />

            {/* 3. Detailed Parameter List for Active Equipment */}
            <RoomEquipmentConfigList
              roomName={room.name}
              equipPoints={equipPoints}
              onUpdatePoint={onUpdatePoint}
              onDeletePoint={onDeletePoint}
            />

            {/* 4. Bottom Action Bar & Inline Custom Form */}
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    onAddPoint(room.id, {
                      point_type: "motor",
                      quantity: 1,
                      name: "Motor Trifásico",
                      power_w: "2200",
                      voltage: "380",
                      notes: "dedicated",
                    })
                  }
                  className="rounded-full bg-slate-100/80 border-slate-200 hover:bg-slate-200 font-bold text-slate-700 text-xs h-9 px-4 flex-1 cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5 mr-1 text-slate-500" /> Motor Trifásico
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomForm(!showCustomForm)}
                  className="rounded-full bg-slate-100/80 border-slate-200 hover:bg-slate-200 font-bold text-slate-700 text-xs h-9 px-4 flex-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Outro Equip.
                </Button>
              </div>

              {showCustomForm && (
                <RoomCustomEquipmentForm
                  customName={customName}
                  setCustomName={setCustomName}
                  customPower={customPower}
                  setCustomPower={setCustomPower}
                  onSubmit={handleAddCustomEquip}
                  onCancel={() => setShowCustomForm(false)}
                />
              )}

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Remover o cômodo "${room.name}"?`)) {
                      onDeleteRoom(room.id);
                    }
                  }}
                  className="text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1.5 transition py-1 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remover cômodo
                </button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
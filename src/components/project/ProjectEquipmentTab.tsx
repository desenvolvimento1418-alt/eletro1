import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Wrench, Plus, Trash2, ArrowRight } from "lucide-react";
import { isPointDedicated } from "@/lib/circuit-calculator";
import { toast } from "sonner";

interface ProjectEquipmentTabProps {
  rooms: any[];
  points: any[];
  onAddPoint: (roomId: string, data: { point_type: string; quantity: number; name: string; power_w: string; voltage?: string; notes?: string }) => void;
  onUpdatePoint: (pid: string, patch: any) => void;
  onDeletePoint: (id: string) => void;
  onProceedToNextStep: () => void;
}

export function ProjectEquipmentTab({
  rooms,
  points,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
  onProceedToNextStep,
}: ProjectEquipmentTabProps) {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || "");
  const [newEquip, setNewEquip] = useState({
    name: "",
    powerW: "1500",
    voltage: "220",
    isDedicated: true,
  });

  const validRoomIds = new Set(rooms.map((r) => r.id));
  const validPoints = points.filter((pt) => !pt.room_id || validRoomIds.has(pt.room_id));

  // Equipment points are those defined specifically or with high power
  const equipmentPoints = validPoints.filter(
    (pt) => !["iluminacao", "luminaria", "spot", "tug", "tomada_simples", "tomada_dupla", "tomada_tripla", "tomada_quadrupla"].includes(pt.point_type)
  );

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) return toast.error("Selecione um cômodo.");
    if (!newEquip.name.trim()) return toast.error("Informe o nome do equipamento.");

    const pW = Number(newEquip.powerW) || 1000;
    onAddPoint(selectedRoomId, {
      point_type: "tue",
      quantity: 1,
      name: newEquip.name.trim(),
      power_w: String(pW),
      voltage: newEquip.voltage,
      notes: newEquip.isDedicated ? "dedicated" : "shared",
    });

    toast.success(`Equipamento "${newEquip.name}" adicionado!`);
    setNewEquip({ name: "", powerW: "1500", voltage: "220", isDedicated: true });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" /> 3. Configuração de Equipamentos & TUEs
          </h2>
          <p className="text-xs text-muted-foreground">
            Defina chuveiros, ar-condicionados, cooktops e outros aparelhos de alta potência.
          </p>
        </div>
      </div>

      {/* Formulário Rápido de Adição */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" /> Adicionar Equipamento Específico
          </CardTitle>
          <CardDescription className="text-xs">
            Aparelhos com potência superior a 1500W recomendam circuito independente (TUE)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddEquipment} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <Label className="text-xs font-semibold">Cômodo / Ambiente</Label>
              <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                <SelectTrigger className="mt-1 h-9 text-xs">
                  <SelectValue placeholder="Selecione o cômodo" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Nome do Equipamento</Label>
              <Input
                placeholder="Ex: Ar Split, Chuveiro..."
                value={newEquip.name}
                onChange={(e) => setNewEquip({ ...newEquip, name: e.target.value })}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Potência (Watts)</Label>
              <Input
                type="number"
                placeholder="Ex: 5500"
                value={newEquip.powerW}
                onChange={(e) => setNewEquip({ ...newEquip, powerW: e.target.value })}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Tensão (V)</Label>
              <Select value={newEquip.voltage} onValueChange={(v) => setNewEquip({ ...newEquip, voltage: v })}>
                <SelectTrigger className="mt-1 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="127">127 V</SelectItem>
                  <SelectItem value="220">220 V</SelectItem>
                  <SelectItem value="380">380 V</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="h-9 text-xs font-bold gap-1">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Lista por Cômodo */}
      <div className="space-y-3">
        {rooms.map((r) => {
          const roomEquips = equipmentPoints.filter((pt) => pt.room_id === r.id);
          if (roomEquips.length === 0) return null;

          return (
            <Card key={r.id}>
              <CardHeader className="py-2.5 bg-muted/30 border-b">
                <CardTitle className="text-sm font-bold flex items-center justify-between">
                  <span>🏠 {r.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {roomEquips.length} equipamento(s)
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 divide-y">
                {roomEquips.map((pt) => {
                  const pW = Number(pt.power_w || 0);
                  const v = Number(pt.voltage || 127);
                  const currentA = v > 0 ? (pW / (v * 0.92)).toFixed(1) : "0";
                  const dedicated = isPointDedicated(pt);

                  return (
                    <div key={pt.id} className="py-2.5 flex items-center justify-between flex-wrap gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-foreground flex items-center gap-1.5">
                          ⚡ {pt.name || pt.point_type.toUpperCase()}
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-secondary">
                            {currentA} A
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          Potência: <b>{pW} W</b> · Tensão: <b>{v} V</b>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {/* Tensão Select */}
                        <Select
                          value={String(pt.voltage || "127")}
                          onValueChange={(val) => onUpdatePoint(pt.id, { voltage: val })}
                        >
                          <SelectTrigger className="h-7 text-[11px] w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="127">127 V</SelectItem>
                            <SelectItem value="220">220 V</SelectItem>
                            <SelectItem value="380">380 V</SelectItem>
                          </SelectContent>
                        </Select>

                        {/* Circuito Independente Toggle */}
                        <div className="flex items-center space-x-1.5">
                          <Checkbox
                            id={`ded-${pt.id}`}
                            checked={dedicated}
                            onCheckedChange={(checked) =>
                              onUpdatePoint(pt.id, { notes: checked ? "dedicated" : "shared" })
                            }
                          />
                          <Label htmlFor={`ded-${pt.id}`} className="cursor-pointer text-[11px] font-semibold">
                            Circuito Independente
                          </Label>
                        </div>

                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onDeletePoint(pt.id)}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* BOTÃO PROSSEGUIR */}
      <div className="pt-4 flex justify-end">
        <Button
          onClick={onProceedToNextStep}
          className="h-12 px-8 font-bold text-sm rounded-xl gap-2 shadow-md"
        >
          <span>SALVAR E PROSSEGUIR PARA CIRCUITOS E DIMENSIONAMENTO</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
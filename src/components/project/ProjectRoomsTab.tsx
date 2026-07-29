import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Sparkles, Zap, ArrowRight } from "lucide-react";
import { POINT_TYPES } from "@/lib/format";
import { PROJECT_PRESETS, ProjectPresetKey, applyPresetToProject } from "@/lib/project-presets";
import { toast } from "sonner";
import { ConfigureRoomDialog, RoomConfigData } from "@/components/project/ConfigureRoomDialog";
import { RoomCardItem } from "@/components/project/RoomCardItem";

interface ProjectRoomsTabProps {
  projectId?: string;
  project?: any;
  rooms: any[];
  points: any[];
  onAddRoom: (data: RoomConfigData) => void;
  onUpdateRoom?: (id: string, data: { name: string; area?: number }) => void;
  onDeleteRoom: (id: string) => void;
  onAddPoint: (roomId: string, data: { point_type: string; quantity: number; name: string; power_w: string; voltage?: string; notes?: string }) => void;
  onUpdatePoint: (pid: string, patch: any) => void;
  onDeletePoint: (id: string) => void;
  onProceedToNextStep: () => void;
  onReloadProject?: () => void;
}

export function ProjectRoomsTab({
  projectId,
  rooms,
  points,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
  onProceedToNextStep,
  onReloadProject,
}: ProjectRoomsTabProps) {
  const [configRoomDialog, setConfigRoomDialog] = useState(false);
  const [presetDialog, setPresetDialog] = useState(false);
  const [applyingPreset, setApplyingPreset] = useState(false);
  const [editingRoom, setEditingRoom] = useState<any | null>(null);

  const [pointDialog, setPointDialog] = useState<{ roomId: string } | null>(null);
  const [pointForm, setPointForm] = useState({
    point_type: "tug",
    quantity: 1,
    name: "",
    power_w: "",
    voltage: "127",
    notes: "shared",
  });

  const validRoomIds = new Set((rooms || []).map((r) => r.id));
  const validPoints = (points || []).filter((pt) => !pt.room_id || validRoomIds.has(pt.room_id));

  const openNewRoom = () => {
    setEditingRoom(null);
    setConfigRoomDialog(true);
  };

  const openEditRoom = (room: any) => {
    setEditingRoom(room);
    setConfigRoomDialog(true);
  };

  const handleConfigSubmit = (data: RoomConfigData) => {
    if (editingRoom && onUpdateRoom) {
      onUpdateRoom(editingRoom.id, {
        name: data.name,
        area: data.area,
      });
      toast.success("Ambiente atualizado!");
    } else {
      onAddRoom(data);
    }
  };

  const handlePointSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pointDialog) {
      onAddPoint(pointDialog.roomId, pointForm);
      setPointForm({ point_type: "tug", quantity: 1, name: "", power_w: "", voltage: "127", notes: "shared" });
      setPointDialog(null);
    }
  };

  const handleApplyPreset = async (key: ProjectPresetKey) => {
    if (!projectId) return;
    setApplyingPreset(true);
    try {
      await applyPresetToProject(projectId, key);
      toast.success("Modelo de levantamento aplicado com sucesso!");
      setPresetDialog(false);
      if (onReloadProject) onReloadProject();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setApplyingPreset(false);
    }
  };

  const totalProjectVA = validPoints.reduce((sum, pt) => {
    const q = pt.quantity || 1;
    const w = pt.power_w || (pt.point_type === "chuveiro" ? 5500 : 100);
    return sum + w * q;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold">2. Cadastro de Cômodos e Pontos</h2>
          <p className="text-xs text-muted-foreground">
            Adicione os cômodos da obra e distribua pontos de tomada e iluminação sem se preocupar com orçamentos por enquanto.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {projectId && (
            <Button onClick={() => setPresetDialog(true)} variant="secondary" size="sm">
              <Sparkles className="h-4 w-4 text-accent mr-1" /> Usar Modelo Pronto
            </Button>
          )}
          <Button onClick={openNewRoom} size="sm">
            <Plus className="h-4 w-4 mr-1" /> Configurar Ambiente
          </Button>
        </div>
      </div>

      {rooms.length === 0 && (
        <Card className="border-dashed border-2">
          <CardContent className="p-8 text-center space-y-4">
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="font-bold text-lg">Comece seu levantamento elétrico</h3>
              <p className="text-sm text-muted-foreground">
                Você pode configurar cada cômodo individualmente definindo os tipos de tomadas e luz, ou utilizar um modelo de planta pré-preenchido.
              </p>
            </div>
            <div className="flex justify-center gap-3 flex-wrap">
              {projectId && (
                <Button onClick={() => setPresetDialog(true)} variant="default">
                  <Sparkles className="h-4 w-4 text-accent mr-1.5" /> Carregar Modelo Pronto
                </Button>
              )}
              <Button onClick={openNewRoom} variant="outline">
                <Plus className="h-4 w-4 mr-1.5" /> Configurar Cômodo
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Renderizar cartões de ambientes */}
      <div className="space-y-4">
        {rooms.map((r) => (
          <RoomCardItem
            key={r.id}
            room={r}
            points={validPoints}
            onUpdateRoom={onUpdateRoom}
            onDeleteRoom={onDeleteRoom}
            onAddPoint={onAddPoint}
            onUpdatePoint={onUpdatePoint}
            onDeletePoint={onDeletePoint}
            onOpenEditRoom={openEditRoom}
          />
        ))}
      </div>

      {/* Resumo de Total Parcial */}
      {rooms.length > 0 && (
        <div className="p-4 rounded-3xl bg-blue-100/70 border border-blue-200 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-extrabold shadow-xs">
              <Zap className="h-5 w-5 fill-white" />
            </div>
            <div>
              <span className="text-xs font-bold text-blue-900 block uppercase tracking-wider">Carga de Pontos Básicos</span>
              <span className="text-2xl font-black text-blue-700">{totalProjectVA.toLocaleString("pt-BR")} VA</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold text-blue-800 uppercase block">Ambientes Cadastrados</span>
            <span className="text-2xl font-black text-blue-900">{rooms.length}</span>
          </div>
        </div>
      )}

      {/* BOTÃO PROSSEGUIR */}
      <div className="pt-4 flex justify-end">
        <Button
          onClick={onProceedToNextStep}
          disabled={rooms.length === 0}
          className="h-12 px-8 font-bold text-sm rounded-xl gap-2 shadow-md"
        >
          <span>SALVAR E PROSSEGUIR PARA EQUIPAMENTOS</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Modal Interativo Configurar Cômodo */}
      <ConfigureRoomDialog
        open={configRoomDialog}
        onOpenChange={setConfigRoomDialog}
        initialData={editingRoom}
        isEditing={!!editingRoom}
        onSubmit={handleConfigSubmit}
      />

      {/* Modal Modelos Prontos de Planta */}
      <Dialog open={presetDialog} onOpenChange={setPresetDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" /> Escolha um Modelo de Levantamento Pronto
            </DialogTitle>
            <DialogDescription>
              Selecione o perfil do imóvel para preencher automaticamente os ambientes e pontos elétricos padrão.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            {PROJECT_PRESETS.map((p) => (
              <Card key={p.key} className="hover:border-primary transition cursor-pointer" onClick={() => handleApplyPreset(p.key as ProjectPresetKey)}>
                <CardContent className="p-4 space-y-2">
                  <h4 className="text-sm font-bold text-primary">{p.title}</h4>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <div className="font-semibold text-xs text-foreground">
                    {p.rooms.length} cômodos incluídos
                  </div>
                  <Button size="sm" variant="secondary" className="w-full mt-2" disabled={applyingPreset}>
                    {applyingPreset ? "Carregando..." : "Aplicar este modelo"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPresetDialog(false)}>Cancelar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Novo Ponto Customizado */}
      <Dialog open={!!pointDialog} onOpenChange={(o) => !o && setPointDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar ponto elétrico</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePointSubmit} className="space-y-3">
            <div>
              <Label>Tipo de Ponto</Label>
              <Select
                value={pointForm.point_type}
                onValueChange={(v) => setPointForm({ ...pointForm, point_type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {POINT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Quantidade</Label>
                <Input
                  type="number"
                  min="1"
                  value={pointForm.quantity}
                  onChange={(e) => setPointForm({ ...pointForm, quantity: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Potência (W)</Label>
                <Input
                  type="number"
                  value={pointForm.power_w}
                  onChange={(e) => setPointForm({ ...pointForm, power_w: e.target.value })}
                  placeholder="Ex.: 100"
                />
              </div>
            </div>

            <div>
              <Label>Tensão (V)</Label>
              <Select
                value={pointForm.voltage}
                onValueChange={(v) => setPointForm({ ...pointForm, voltage: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="127">127 V</SelectItem>
                  <SelectItem value="220">220 V</SelectItem>
                  <SelectItem value="380">380 V</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Rótulo / Descrição (opcional)</Label>
              <Input
                value={pointForm.name}
                onChange={(e) => setPointForm({ ...pointForm, name: e.target.value })}
                placeholder="Ex.: Tomada bancada"
              />
            </div>

            <DialogFooter>
              <Button type="submit">Adicionar Ponto</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
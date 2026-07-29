import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Zap,
  Plus,
  Minus,
  Camera,
  ShieldCheck,
  Package,
  FileText,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Trash2,
  Share2,
  MessageCircle,
  Home,
  User,
  Wrench,
  Layers,
  Menu,
  Settings,
  Zap as ZapIcon,
  Activity,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR } from "@/lib/format";
import { generateProjectTakeoff } from "@/lib/project-takeoff";
import { ALL_EQUIPMENT } from "@/components/project/RoomCardItem";

import { FieldChecklistSection, ChecklistState } from "./FieldChecklistSection";
import { ProjectPhotoGallery } from "@/components/project/ProjectPhotoGallery";
import { FieldWorkLogSection } from "./FieldWorkLogSection";
import { ServiceSpecQuestions } from "@/components/project/ServiceSpecQuestions";

interface FieldRoomEquipment {
  type: string;
  customName?: string;
  quantity: number;
  powerW: number;
  voltage: string;
  notes?: string;
}

interface FieldRoom {
  id: string;
  name: string;
  area?: number;
  width?: number;
  length?: number;
  distanceToPanel?: number;
  panelReference?: string;
  observations?: string;
  configOpen?: boolean;
  equipment: FieldRoomEquipment[];
}

// Basic electrical point types (start empty; professional adds explicitly)
const BASIC_POINTS: { type: string; name: string; powerW: number; icon: string; defaultVoltage: string }[] = [
  { type: "iluminacao", name: "Iluminação", powerW: 100, icon: "💡", defaultVoltage: "127" },
  { type: "interruptor_simples", name: "Interruptor Simples", powerW: 0, icon: "🔘", defaultVoltage: "127" },
  { type: "interruptor_paralelo", name: "Interruptor Paralelo", powerW: 0, icon: "🔀", defaultVoltage: "127" },
  { type: "tug", name: "Tomada 10A", powerW: 100, icon: "🔌", defaultVoltage: "127" },
  { type: "tomada_20a", name: "Tomada 20A", powerW: 600, icon: "⚡", defaultVoltage: "127" },
];

interface FieldSurveyWizardProps {
  initialStep?: number;
  onFinish?: () => void;
}

const SERVICE_TYPES: { key: string; label: string }[] = [
  { key: "instalacao_nova", label: "Instalação elétrica nova" },
  { key: "reforma", label: "Reforma elétrica" },
  { key: "manutencao", label: "Manutenção" },
  { key: "troca_quadro", label: "Troca de quadro elétrico" },
  { key: "adequacao_nbr", label: "Adequação elétrica (NBR 5410)" },
  { key: "instalacao_equipamentos", label: "Instalação de equipamentos" },
];

// Converte o ChecklistState do wizard para o formato consumido pelo takeoff
function toChecklistInput(c: any, spec?: any) {
  return {
    hasDR: c.hasDR,
    hasDPS: c.hasDPS,
    boardAdequate: c.busbarAdequate,
    circuitsIdentified: c.circuitsIdentified,
    cablesHeating: c.cablesHeating,
    oldWiring: c.oldWiring,
    needsAdequacy: c.needsAdequacy,
    hasGrounding: c.oldWiring === "sim" ? "nao" : "sim",
    notes: c.generalNotes,
    serviceSpec: spec ?? {},
  } as any;
}

export function FieldSurveyWizard({ initialStep = 1 }: FieldSurveyWizardProps) {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [step, setStep] = useState<number>(initialStep);

  // Step 1: Cliente & Visita
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [visitDate, setVisitDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [serviceType, setServiceType] = useState("instalacao_nova");
  const [serviceSpec, setServiceSpec] = useState<any>({});
  const currentServiceLabel =
    SERVICE_TYPES.find((s) => s.key === serviceType)?.label || serviceType;

  // Step 2: Ambientes
  const [rooms, setRooms] = useState<FieldRoom[]>([]);
  const [newRoomName, setNewRoomName] = useState("");
  const [addEquipmentRoomId, setAddEquipmentRoomId] = useState<string | null>(
    null
  );

  // Step 3 & 4: Checklist & Protection
  const [checklist, setChecklist] = useState<ChecklistState>({
    supplyType: "monofasico",
    hasDR: "nao",
    hasDPS: "nao",
    circuitsIdentified: "nao",
    busbarAdequate: "sim",
    cablesHeating: "nao",
    oldWiring: "sim",
    needsAdequacy: "sim",
  });

  // Step 6: Orçamento Rápido
  const [materialSupplyMode, setMaterialSupplyMode] = useState<
    "electrician" | "client"
  >("electrician");
  const [laborValue, setLaborValue] = useState<number>(0);
  const laborEditedRef = useRef(false);
  const [execDays, setExecDays] = useState<number>(3);
  const [budgetNotes, setBudgetNotes] = useState("");

  // State to track generated IDs
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [createdBudgetId, setCreatedBudgetId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modals
  const [addEquipmentModalOpen, setAddEquipmentModalOpen] = useState(false);
  const [selectedEquipmentType, setSelectedEquipmentType] = useState<
    string | null
  >(null);
  const [editEquipmentModalOpen, setEditEquipmentModalOpen] = useState(false);
  const [editRoomId, setEditRoomId] = useState<string | null>(null);
  const [editEquipmentIndex, setEditEquipmentIndex] = useState<number | null>(
    null
  );
  const [editPower, setEditPower] = useState("");
  const [editVoltage, setEditVoltage] = useState("127");
  const [editDedicated, setEditDedicated] = useState(false);

  // Custom point state
  const [customName, setCustomName] = useState("");
  const [customPower, setCustomPower] = useState("");
  const [customVoltage, setCustomVoltage] = useState("127");

  // Helper to get default equipment by type (basic point, equipment or custom)
  const getDefaultEquipment = (type: string): FieldRoomEquipment | undefined => {
    const basic = BASIC_POINTS.find((b) => b.type === type);
    if (basic) {
      return {
        type: basic.type,
        quantity: 1,
        powerW: basic.powerW,
        voltage: basic.defaultVoltage,
        notes: basic.type === "tomada_20a" ? "dedicated" : "shared",
      };
    }
    const eq = ALL_EQUIPMENT.find((e) => e.type === type);
    if (!eq) return undefined;
    const defaultVoltage =
      type === "chuveiro" || type === "ar_condicionado" ? "220" : "127";
    const isHeavy =
      ["chuveiro", "ar_condicionado", "cooktop", "forno", "aquecedor"].includes(
        type
      ) || eq.powerW >= 1500;
    const notes = isHeavy ? "dedicated" : "shared";
    return { type, quantity: 1, powerW: eq.powerW, voltage: defaultVoltage, notes };
  };

  // Display name helper (handles basic + equipment + custom)
  const getDisplayName = (eq: FieldRoomEquipment): { name: string; icon: string } => {
    if (eq.type === "custom") return { name: eq.customName || "Personalizado", icon: "⚙️" };
    const basic = BASIC_POINTS.find((b) => b.type === eq.type);
    if (basic) return { name: basic.name, icon: basic.icon };
    const item = ALL_EQUIPMENT.find((e) => e.type === eq.type);
    return { name: item?.name || eq.type.toUpperCase(), icon: item?.icon || "⚡" };
  };

  // Room handlers
  const addRoom = () => {
    if (!newRoomName.trim()) return toast.error("Informe o nome do ambiente.");
    const newRoom: FieldRoom = {
      id: `room-${Date.now()}`,
      name: newRoomName.trim(),
      equipment: [],
      configOpen: true,
    };
    setRooms([...rooms, newRoom]);
    setNewRoomName("");
    toast.success(`Ambiente "${newRoom.name}" adicionado.`);
  };

  const updateRoom = (id: string, patch: Partial<FieldRoom>) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const removeRoom = (id: string) => {
    setRooms((prev) => prev.filter((r) => r.id !== id));
  };

  // Equipment handlers
  const openAddEquipmentModal = (roomId: string) => {
    setAddEquipmentRoomId(roomId);
    setSelectedEquipmentType(null);
    setCustomName("");
    setCustomPower("");
    setCustomVoltage("127");
    setAddEquipmentModalOpen(true);
  };

  const closeAddEquipmentModal = () => {
    setAddEquipmentModalOpen(false);
    setAddEquipmentRoomId(null);
    setSelectedEquipmentType(null);
  };

  const handleAddEquipment = () => {
    if (!addEquipmentRoomId) return;

    let newEq: FieldRoomEquipment | undefined;

    if (selectedEquipmentType === "custom") {
      const power = Number(customPower) || 0;
      if (!customName.trim()) return toast.error("Informe o nome do ponto personalizado.");
      newEq = {
        type: "custom",
        customName: customName.trim(),
        quantity: 1,
        powerW: power,
        voltage: customVoltage,
        notes: power >= 1500 ? "dedicated" : "shared",
      };
    } else if (selectedEquipmentType) {
      newEq = getDefaultEquipment(selectedEquipmentType);
    }

    if (!newEq) return;

    setRooms((prev) =>
      prev.map((room) =>
        room.id === addEquipmentRoomId
          ? { ...room, equipment: [...room.equipment, newEq!] }
          : room
      )
    );
    closeAddEquipmentModal();
    toast.success(`${getDisplayName(newEq).name} adicionado.`);
  };

  const openEditEquipmentModal = (
    roomId: string,
    equipmentIndex: number
  ) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return;
    const eq = room.equipment[equipmentIndex];
    if (!eq) return;
    setEditRoomId(roomId);
    setEditEquipmentIndex(equipmentIndex);
    setEditPower(String(eq.powerW));
    setEditVoltage(eq.voltage);
    setEditDedicated(eq.notes === "dedicated");
    setEditEquipmentModalOpen(true);
  };

  const closeEditEquipmentModal = () => {
    setEditEquipmentModalOpen(false);
    setEditRoomId(null);
    setEditEquipmentIndex(null);
    setEditPower("");
    setEditVoltage("127");
    setEditDedicated(false);
  };

  const handleUpdateEquipment = () => {
    if (
      editRoomId === null ||
      editEquipmentIndex === null
    ) {
      return;
    }
    const powerW = Number(editPower);
    if (isNaN(powerW) || powerW <= 0) {
      toast.error("Potência inválida");
      return;
    }
    setRooms((prev) =>
      prev.map((room) =>
        room.id === editRoomId
          ? {
              ...room,
              equipment: room.equipment.map((eq, idx) =>
                idx === editEquipmentIndex
                  ? {
                      ...eq,
                      powerW,
                      voltage: editVoltage,
                      notes: editDedicated ? "dedicated" : "shared",
                    }
                  : eq
              ),
            }
          : room
      )
    );
    closeEditEquipmentModal();
    toast.success("Equipamento atualizado");
  };

  const handleRemoveEquipment = (roomId: string, equipmentIndex: number) => {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              equipment: room.equipment.filter(
                (_, idx) => idx !== equipmentIndex
              ),
            }
          : room
      )
    );
    toast.info("Equipamento removido");
  };

  const handleChangeEquipmentQuantity = (
    roomId: string,
    equipmentIndex: number,
    delta: number
  ) => {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              equipment: room.equipment.map((eq, idx) =>
                idx === equipmentIndex
                  ? {
                      ...eq,
                      quantity: Math.max(0, eq.quantity + delta),
                    }
                  : eq
              ),
            }
          : room
      )
    );
    // Remove if quantity becomes 0
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              equipment: room.equipment.filter(
                (eq) => eq.quantity > 0
              ),
            }
          : room
      )
    );
  };

  // Convert room equipment into project takeoff point structure
  const buildPointsFromRooms = () => {
    const pts: any[] = [];
    rooms.forEach((r) => {
      r.equipment.forEach((eq) => {
        pts.push({
          room_id: r.id,
          point_type: eq.type,
          name: eq.type === "custom" ? eq.customName : null,
          quantity: eq.quantity,
          power_w: eq.powerW,
          voltage: eq.voltage,
          notes: eq.notes,
        });
      });
    });
    return pts;
  };

  // Live calculation of materials from room data
  const generatedPoints = buildPointsFromRooms();
  const mockRooms = rooms.map((r) => ({
    id: r.id,
    name: r.name,
    area: r.area && r.area > 0 ? r.area : 12,
  }));
  const takeoff = generateProjectTakeoff(
    { supply_type: checklist.supplyType, voltage: "127/220" },
    mockRooms,
    generatedPoints,
    [],
    [],
    {
      defaultMode: materialSupplyMode,
      serviceType: serviceType as any,
      checklist: toChecklistInput(checklist, serviceSpec),
    }
  );

  const materialsTotal =
    materialSupplyMode === "electrician" ? takeoff.rawMaterialsTotal : 0;
  const servicesTotal = takeoff.servicesTotal;

  // Sincroniza mão de obra sugerida com o cálculo do motor de takeoff
  // enquanto o usuário não editar manualmente.
  useEffect(() => {
    if (!laborEditedRef.current) {
      setLaborValue(Math.round(servicesTotal));
    }
  }, [servicesTotal]);

  const grandTotal = laborValue + materialsTotal;

  const serviceItems = takeoff.items.filter((i) => i.kind === "service");
  const materialItems = takeoff.items.filter((i) => i.kind === "material");

  // Final Action: Save Project & Create Budget
  const handleSaveAndGenerateBudget = async () => {
    setIsSaving(true);
    try {
      const user = (await supabase.auth.getUser()).data.user!;

      // 1. Create or find Client
      let clientId: string | null = null;
      if (clientName.trim()) {
        const { data: cData } = await supabase
          .from("clients")
          .insert({
            user_id: user.id,
            name: clientName.trim(),
            phone: clientPhone || null,
            address: clientAddress || null,
          })
          .select("id")
          .single();
        if (cData) clientId = cData.id;
      }

      // 2. Create Project
      const { data: pData, error: pErr } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          client_id: clientId,
          name: `Levantamento de Campo — ${clientName || "Visita"}`,
          property_type: "residencial",
          supply_type: checklist.supplyType,
          voltage: "127/220",
          address: clientAddress || null,
          description: `Serviço: ${currentServiceLabel}. Obs: ${checklist.generalNotes || "Levantamento rápido via Modo Campo"}`,
          status: "orcamento",
          service_type: serviceType,
          checklist: toChecklistInput(checklist, serviceSpec),
        } as any)
        .select("id")
        .single();

      if (pErr || !pData) throw pErr ?? new Error("Erro ao criar projeto.");
      const projectId = pData.id;
      setCreatedProjectId(projectId);

      // 3. Insert Rooms & Points into DB
      for (const r of rooms) {
        const { data: rData } = await supabase
          .from("rooms")
          .insert({
            user_id: user.id,
            project_id: projectId,
            name: r.name,
            area: r.area && r.area > 0 ? r.area : 12,
            width: r.width ?? null,
            length: r.length ?? null,
            distance_to_panel_m: r.distanceToPanel ?? null,
            panel_reference: r.panelReference || null,
            notes: r.observations || null,
          } as any)
          .select("id")
          .single();

        if (rData) {
          const roomPts = generatedPoints.filter(
            (pt) => pt.room_id === r.id
          );
          if (roomPts.length > 0) {
            const dbPts = roomPts.map((pt) => ({
              ...pt,
              user_id: user.id,
              project_id: projectId,
              room_id: rData.id,
            }));
            await supabase
              .from("electrical_points")
              .insert(dbPts);
          }
        }
      }

      // 4. Create Budget Record
      const { data: bData, error: bErr } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          project_id: projectId,
          client_id: clientId,
          title: `Orçamento de Campo — ${currentServiceLabel}`,
          status: "rascunho",
          kind: "rapido",
          materials_total: materialsTotal,
          services_total: laborValue,
          grand_total: grandTotal,
          observations: `Prazo de execução: ${execDays} dia(s).\\n${budgetNotes || ""}\\nFornecimento de materiais: ${materialSupplyMode === "electrician" ? "Eletricista" : "Cliente"}.`,
        })
        .select("id")
        .single();

      if (bErr || !bData) throw bErr ?? new Error("Erro ao criar orçamento.");
      setCreatedBudgetId(bData.id);

      // Insert Budget Items
      const budgetItems = [
        {
          user_id: user.id,
          budget_id: bData.id,
          item_kind: "service",
          description: `Mão de obra para ${serviceType}`,
          unit: "serv",
          quantity: 1,
          unit_price: laborValue,
          total: laborValue,
          origin: "manual",
        },
        ...takeoff.items.map((it, idx) => ({
          user_id: user.id,
          budget_id: bData.id,
          item_kind: it.kind,
          description: it.description,
          unit: it.unit,
          quantity: it.quantity,
          unit_price:
            materialSupplyMode === "electrician"
              ? it.unitPrice
              : 0,
          total:
            materialSupplyMode === "electrician"
              ? it.totalPrice
              : 0,
          supplied_by: materialSupplyMode,
          origin: "auto",
          sort_order: idx + 1,
        })),
      ];

      await supabase.from("budget_items").insert(budgetItems);

      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["budgets"] });

      toast.success(
        "Levantamento e Orçamento de Campo salvos com sucesso!"
      );
      setStep(7); // Advance to completion step
    } catch (e: any) {
      toast.error(`Erro ao salvar: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto pb-12">
      {/* Wizard Step Progress Bar */}
      <div className="bg-card p-3 rounded-2xl border flex items-center justify-between text-xs font-bold shadow-xs">
        <button
          type="button"
          onClick={() => setStep(Math.max(1, step - 1))}
          disabled={step === 1 || step === 7}
          className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 disabled:opacity-30 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <span className="text-foreground flex items-center gap-1.5">
          <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">
            {step}
          </span>
          {step === 1 && "Visita & Cliente"}
          {step === 2 && "Ambientes & Pontos"}
          {step === 3 && "Registro Fotográfico"}
          {step === 4 && "Checklist Elétrico"}
          {step === 5 && "Cálculo de Materiais"}
          {step === 6 && "Orçamento Rápido"}
          {step === 7 && "Obra Criada!"}
        </span>

        <span className="text-muted-foreground font-mono text-[11px]">
          {step}/7
        </span>
      </div>

      {/* STEP 1: DADOS DO CLIENTE & VISITA */}
      {step === 1 && (
        <Card className="rounded-2xl border-2 space-y-4">
          <CardHeader className="p-4 pb-0">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> 1. Cadastro Rápido da Visita
            </CardTitle>
            <CardDescription className="text-xs">
              Preencha os dados básicos do cliente em campo
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-3">
            <div>
              <Label className="text-xs font-bold">Nome do Cliente*</Label>
              <Input
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: João da Silva"
                className="h-10 text-xs rounded-xl mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs font-bold">Telefone / WhatsApp</Label>
                <Input
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="(11) 99999-8888"
                  className="h-10 text-xs rounded-xl mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Data da Visita</Label>
                <Input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="h-10 text-xs rounded-xl mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold">Endereço da Obra</Label>
              <Input
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="Rua, número e bairro"
                className="h-10 text-xs rounded-xl mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-bold">Tipo de Serviço Elétrico</Label>
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                {SERVICE_TYPES.map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setServiceType(st.key);
                      setServiceSpec({});
                    }}
                    className={`p-2.5 rounded-xl text-xs font-bold transition text-left border cursor-pointer ${
                      serviceType === st.key
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-muted/40 hover:bg-muted text-foreground border-slate-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="mt-3">
                <ServiceSpecQuestions
                  serviceType={serviceType as any}
                  spec={serviceSpec}
                  onChange={setServiceSpec}
                />
              </div>
            </div>

            <Button
              type="button"
              onClick={() => {
                if (!clientName.trim())
                  return toast.error("Informe o nome do cliente.");
                setStep(2);
              }}
              className="w-full h-11 text-xs font-bold rounded-xl gap-2 mt-2 cursor-pointer shadow-md"
            >
              <span>PROSSEGUIR PARA LEVANTAMENTO POR AMBIENTE</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: LEVANTAMENTO POR AMBIENTE */}
      {step === 2 && (
        <div className="space-y-4">
          <Card className="rounded-2xl border-2">
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Home className="h-5 w-5 text-primary" /> 2. Levantamento por Ambiente
                </CardTitle>
                <CardDescription className="text-xs">
                  Toque nos botões para ajustar os equipamentos rapidamente
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              {rooms.map((r) => (
                <div key={r.id} className="p-3 bg-muted/20 border rounded-2xl space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="font-extrabold text-sm text-foreground">
                      🏠 {r.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateRoom(r.id, { configOpen: !r.configOpen })}
                        className="text-xs font-bold text-primary px-2 py-1 rounded-md hover:bg-primary/10 transition flex items-center gap-1"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        {r.configOpen ? "Ocultar" : "Configurar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRoom(r.id)}
                        className="text-slate-400 hover:text-red-600 transition cursor-pointer p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Room configuration (dimensions + panel) */}
                  {r.configOpen && (
                    <div className="p-3 bg-white/60 border rounded-xl space-y-3">
                      <div>
                        <Label className="text-[11px] font-bold text-slate-600">Dados do ambiente</Label>
                        <div className="grid grid-cols-3 gap-2 mt-1">
                          <div>
                            <Label className="text-[10px] text-muted-foreground">Área (m²)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={r.area ?? ""}
                              onChange={(e) =>
                                updateRoom(r.id, {
                                  area: e.target.value ? Number(e.target.value) : undefined,
                                })
                              }
                              placeholder="12"
                              className="h-9 text-xs rounded-lg mt-0.5"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px] text-muted-foreground">Largura (m)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={r.width ?? ""}
                              onChange={(e) => {
                                const w = e.target.value ? Number(e.target.value) : undefined;
                                const area = w && r.length ? +(w * r.length).toFixed(2) : r.area;
                                updateRoom(r.id, { width: w, area });
                              }}
                              placeholder="3"
                              className="h-9 text-xs rounded-lg mt-0.5"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px] text-muted-foreground">Comp. (m)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={r.length ?? ""}
                              onChange={(e) => {
                                const l = e.target.value ? Number(e.target.value) : undefined;
                                const area = l && r.width ? +(r.width * l).toFixed(2) : r.area;
                                updateRoom(r.id, { length: l, area });
                              }}
                              placeholder="4"
                              className="h-9 text-xs rounded-lg mt-0.5"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-[11px] font-bold text-slate-600">Dimensionamento</Label>
                        <div className="grid grid-cols-2 gap-2 mt-1">
                          <div>
                            <Label className="text-[10px] text-muted-foreground">Distância ao quadro (m)</Label>
                            <Input
                              type="number"
                              step="0.5"
                              value={r.distanceToPanel ?? ""}
                              onChange={(e) =>
                                updateRoom(r.id, {
                                  distanceToPanel: e.target.value ? Number(e.target.value) : undefined,
                                })
                              }
                              placeholder="8"
                              className="h-9 text-xs rounded-lg mt-0.5"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px] text-muted-foreground">Localização do quadro</Label>
                            <Input
                              value={r.panelReference ?? ""}
                              onChange={(e) => updateRoom(r.id, { panelReference: e.target.value })}
                              placeholder="Ex: Área de serviço"
                              className="h-9 text-xs rounded-lg mt-0.5"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-[10px] text-muted-foreground">Observações</Label>
                        <Input
                          value={r.observations ?? ""}
                          onChange={(e) => updateRoom(r.id, { observations: e.target.value })}
                          placeholder="Detalhes do ambiente, restrições, referências…"
                          className="h-9 text-xs rounded-lg mt-0.5"
                        />
                      </div>
                    </div>
                  )}

                  {/* Points list */}
                  {r.equipment.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-2">
                      Ambiente vazio. Toque em "Adicionar Ponto" para selecionar os pontos existentes.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {r.equipment.map((eq, idx) => {
                        const d = getDisplayName(eq);
                        return (
                          <div
                            key={`${r.id}-${eq.type}-${idx}`}
                            className="p-2 bg-white border rounded-xl flex items-center justify-between space-x-3"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{d.icon}</span>
                              <div>
                                <span className="font-bold text-slate-900">{d.name}</span>
                                <span className="text-xs text-slate-500">
                                  {" "}({eq.quantity}×{eq.powerW > 0 ? ` · ${eq.powerW}W` : ""})
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleChangeEquipmentQuantity(r.id, idx, -1)}
                                disabled={eq.quantity <= 0}
                                className="h-6 w-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs"
                              >
                                -
                              </button>
                              <span className="font-black text-xs w-5 text-center">{eq.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleChangeEquipmentQuantity(r.id, idx, 1)}
                                className="h-6 w-6 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold flex items-center justify-center text-xs"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => openEditEquipmentModal(r.id, idx)}
                              className="text-slate-400 hover:text-blue-600 transition cursor-pointer p-1"
                            >
                              <Wrench className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add point button */}
                  <div className="mt-2">
                    <Button
                      type="button"
                      onClick={() => openAddEquipmentModal(r.id)}
                      className="w-full h-10 text-xs font-bold rounded-xl gap-2"
                    >
                      <Plus className="h-3 w-3" /> Adicionar Ponto
                    </Button>
                  </div>
                </div>
              ))}

              {/* Add custom room form */}
              <div className="pt-2 flex gap-2">
                <Input
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Nome de novo ambiente (Ex: Varanda)"
                  className="h-10 text-xs rounded-xl"
                />
                <Button type="button" onClick={addRoom} className="h-10 px-4 font-bold text-xs gap-1">
                  <Plus className="h-4 w-4" /> Adicionar
                </Button>
              </div>

              <Button
                type="button"
                onClick={() => setStep(3)}
                className="w-full h-11 text-xs font-bold rounded-xl gap-2 mt-4 cursor-pointer shadow-md"
              >
                <span>PROSSEGUIR PARA FOTOS DA OBRA</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 3: REGISTRO FOTOGRÁFICO */}
      {step === 3 && (
        <div className="space-y-4">
          <ProjectPhotoGallery
            projectId={createdProjectId || undefined}
            stepKey="campo"
            title="3. Fotos da Visita / Obra"
            description="Tire fotos com a câmera do celular de quadros, instalações ou problemas encontrados"
          />

          <Button
            type="button"
            onClick={() => setStep(4)}
            className="w-full h-11 text-xs font-bold rounded-xl gap-2 cursor-pointer shadow-md"
          >
            <span>PROSSEGUIR PARA CHECKLIST ELÉTRICO</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* STEP 4: CHECKLIST ELÉTRICO */}
      {step === 4 && (
        <div className="space-y-4">
          <FieldChecklistSection initialState={checklist} onChange={setChecklist} />

          <Button
            type="button"
            onClick={() => setStep(5)}
            className="w-full h-11 text-xs font-bold rounded-xl gap-2 cursor-pointer shadow-md"
          >
            <span>CALCULAR LISTA DE MATERIAIS</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* STEP 5: CÁLCULO DE MATERIAL */}
      {step === 5 && (
        <Card className="rounded-2xl border-2 space-y-4">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" /> 5. Cálculo de Materiais
            </CardTitle>
            <CardDescription className="text-xs">
              Serviços e materiais gerados a partir de {rooms.length} ambiente(s), {generatedPoints.length} ponto(s), tipo de serviço e checklist.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            {/* SEÇÃO 1: SERVIÇOS EXECUTADOS */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-black uppercase flex items-center gap-1.5 text-primary">
                  <Wrench className="h-3.5 w-3.5" /> Serviços Executados
                </span>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {brl(servicesTotal)}
                </span>
              </div>
              <div className="overflow-x-auto border rounded-xl">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-primary/10 text-muted-foreground font-bold uppercase border-b">
                      <th className="py-2.5 px-3">Serviço</th>
                      <th className="py-2.5 px-2 text-center">Qtd</th>
                      <th className="py-2.5 px-2 text-center">Un.</th>
                      <th className="py-2.5 px-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {serviceItems.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-3 px-3 text-center text-muted-foreground italic">
                          Nenhum serviço identificado. Revise o tipo de serviço e as perguntas técnicas.
                        </td>
                      </tr>
                    ) : (
                      serviceItems.map((it, idx) => (
                        <tr key={`s-${idx}`} className="hover:bg-muted/30">
                          <td className="py-2 px-3 font-semibold text-foreground">{it.description}</td>
                          <td className="py-2 px-2 text-center font-bold text-primary">{it.quantity}</td>
                          <td className="py-2 px-2 text-center text-muted-foreground">{it.unit}</td>
                          <td className="py-2 px-2 text-right font-bold">{brl(it.totalPrice)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SEÇÃO 2: MATERIAIS NECESSÁRIOS */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-black uppercase flex items-center gap-1.5 text-amber-700">
                  <Package className="h-3.5 w-3.5" /> Materiais Necessários
                </span>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {brl(takeoff.rawMaterialsTotal)}
                </span>
              </div>
              <div className="overflow-x-auto border rounded-xl">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-amber-500/10 text-muted-foreground font-bold uppercase border-b">
                      <th className="py-2.5 px-3">Material / Insumo</th>
                      <th className="py-2.5 px-2 text-center">Qtd</th>
                      <th className="py-2.5 px-2 text-center">Un.</th>
                      <th className="py-2.5 px-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {materialItems.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-3 px-3 text-center text-muted-foreground italic">
                          Nenhum material necessário para este serviço.
                        </td>
                      </tr>
                    ) : (
                      materialItems.map((it, idx) => (
                        <tr key={`m-${idx}`} className="hover:bg-muted/30">
                          <td className="py-2 px-3 font-semibold text-foreground">
                            {it.description}
                            {it.supplied_by === "client" && (
                              <span className="ml-1 text-[10px] font-bold text-amber-600">(cliente fornece)</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-center font-bold text-primary">{it.quantity}</td>
                          <td className="py-2 px-2 text-center text-muted-foreground">{it.unit}</td>
                          <td className="py-2 px-2 text-right font-bold">{brl(it.totalPrice)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RESUMO DO CÁLCULO */}
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Serviços Executados:</span>
                <span className="font-bold">{brl(servicesTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Materiais ({materialSupplyMode === "electrician" ? "eletricista" : "cliente"}):</span>
                <span className="font-bold">{brl(materialsTotal)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t text-sm font-black text-primary">
                <span>TOTAL DO ORÇAMENTO:</span>
                <span>{brl(servicesTotal + materialsTotal)}</span>
              </div>
            </div>


            <Button
              type="button"
              onClick={() => setStep(6)}
              className="w-full h-11 text-xs font-bold rounded-xl gap-2 mt-2 cursor-pointer shadow-md"
            >
              <span>PROSSEGUIR PARA GERAR ORÇAMENTO</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* STEP 6: ORÇAMENTO RÁPIDO */}
      {step === 6 && (
        <Card className="rounded-2xl border-2 space-y-4">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> 6. Opções do Orçamento
            </CardTitle>
            <CardDescription className="text-xs">
              Ajuste as regras financeiras e a mão de obra
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            {/* Supply Mode */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Responsabilidade de Materiais</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMaterialSupplyMode("electrician")}
                  className={`p-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                    materialSupplyMode === "electrician"
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <div>🔘 Eletricista Fornece</div>
                  <span className="text-[10px] font-normal opacity-80 block mt-0.5">
                    Soma valor dos materiais
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMaterialSupplyMode("client")}
                  className={`p-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                    materialSupplyMode === "client"
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <div>🔘 Cliente Fornece</div>
                  <span className="text-[10px] font-normal opacity-80 block mt-0.5">
                    Apenas lista de compras (R$ 0)
                  </span>
                </button>
              </div>
            </div>

            {/* Financial inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">Valor Mão de Obra (R$)</Label>
                <Input
                  type="number"
                  step="50"
                  value={laborValue}
                  onChange={(e) => {
                    laborEditedRef.current = true;
                    setLaborValue(Number(e.target.value));
                  }}
                  className="h-10 text-xs rounded-xl mt-1 font-bold"
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Prazo Estimado (Dias)</Label>
                <Input
                  type="number"
                  min="1"
                  value={execDays}
                  onChange={(e) => setExecDays(Number(e.target.value))}
                  className="h-10 text-xs rounded-xl mt-1"
                />
              </div>
            </div>

            {/* Summary display */}
            <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mão de Obra:</span>
                <span className="font-bold">{brl(laborValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Materiais ({materialSupplyMode === "electrician" ? "Eletricista" : "Cliente"}):</span>
                <span className="font-bold">{brl(materialsTotal)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t text-sm font-black text-primary">
                <span>TOTAL ESTIMADO:</span>
                <span>{brl(grandTotal)}</span>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleSaveAndGenerateBudget}
              disabled={isSaving}
              className="w-full h-12 text-sm font-bold rounded-xl gap-2 cursor-pointer shadow-lg shadow-primary/20"
            >
              <CheckCircle2 className="h-5 w-5" />
              {isSaving ? "Salvando Levantamento..." : "FINALIZAR & SALVAR ORÇAMENTO"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* STEP 7: CONCLUSÃO E AÇÕES */}
      {step === 7 && (
        <div className="space-y-4">
          <Card className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/30">
            <CardContent className="p-6 text-center space-y-3">
              <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-extrabold text-foreground">
                Levantamento e Orçamento Concluídos!
              </h2>
              <p className="text-xs text-muted-foreground">
                Os dados da visita de <b>{clientName}</b> foram salvos no sistema.
              </p>

              <div className="pt-3 space-y-2">
                {createdBudgetId && (
                  <Button
                    onClick={() =>
                      navigate({
                        to: "/budgets/$id",
                        params: { id: createdBudgetId },
                      })
                    }
                    className="w-full h-11 text-xs font-bold gap-2"
                  >
                    <FileText className="h-4 w-4" /> Abrir e Compartilhar Orçamento
                  </Button>
                )}

                {createdProjectId && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      navigate({
                        to: "/projects/$id",
                        params: { id: createdProjectId },
                      })
                    }
                    className="w-full h-11 text-xs font-bold gap-2"
                  >
                    <Layers className="h-4 w-4" /> Abrir no Modo Projeto Completo (NBR 5410)
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Diário de Obra rápido */}
          {createdProjectId && <FieldWorkLogSection projectId={createdProjectId} />}
        </div>
      )}

      {/* Add Equipment Modal */}
      <Dialog open={addEquipmentModalOpen} onOpenChange={setAddEquipmentModalOpen}>
        <DialogContent className="max-w-md p-6 bg-slate-50/90 border-none rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b-0 space-y-0 shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">⚙️</span>
              <div>
                <DialogTitle className="text-xl font-bold text-slate-800">
                  Adicionar Ponto Elétrico
                </DialogTitle>
                <p className="text-xs text-slate-400 font-medium">
                  Selecione um tipo de ponto ou cadastre um personalizado
                </p>
              </div>
            </div>
            <DialogClose asChild>
              <button
                className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogClose>
          </DialogHeader>

          <form className="space-y-4 pt-1 overflow-y-auto flex-1 pr-1">
            <div>
              <Label className="text-xs font-bold text-slate-700">Pontos básicos</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                {BASIC_POINTS.map((bp) => (
                  <button
                    key={bp.type}
                    type="button"
                    onClick={() => setSelectedEquipmentType(bp.type)}
                    className={`p-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                      selectedEquipmentType === bp.type
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-2xl">{bp.icon}</span>
                      <span className="text-[11px] font-bold">{bp.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold text-slate-700">Equipamentos específicos</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                {ALL_EQUIPMENT.map((eq) => (
                  <button
                    key={eq.type}
                    type="button"
                    onClick={() => setSelectedEquipmentType(eq.type)}
                    className={`p-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                      selectedEquipmentType === eq.type
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-2xl">{eq.icon}</span>
                      <span className="text-[10px] font-bold">{eq.name}</span>
                      <span className="text-[9px] text-slate-400 font-medium">{eq.powerW}W</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setSelectedEquipmentType("custom")}
                className={`w-full p-3 rounded-xl text-xs font-bold border transition text-left cursor-pointer ${
                  selectedEquipmentType === "custom"
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                ➕ Ponto personalizado
              </button>

              {selectedEquipmentType === "custom" && (
                <div className="mt-2 p-3 border rounded-xl bg-white space-y-2">
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Nome do ponto*</Label>
                    <Input
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Ex: Motor do portão externo"
                      className="h-9 text-xs rounded-lg mt-0.5"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Potência (W)</Label>
                      <Input
                        type="number"
                        value={customPower}
                        onChange={(e) => setCustomPower(e.target.value)}
                        placeholder="0"
                        className="h-9 text-xs rounded-lg mt-0.5"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Tensão (V)</Label>
                      <Select value={customVoltage} onValueChange={setCustomVoltage}>
                        <SelectTrigger className="h-9 text-xs mt-0.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="127">127V</SelectItem>
                          <SelectItem value="220">220V</SelectItem>
                          <SelectItem value="380">380V</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={closeAddEquipmentModal}
                className="rounded-full h-11 px-6 bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleAddEquipment}
                disabled={!selectedEquipmentType}
                className="rounded-full h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
              >
                Adicionar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Equipment Modal */}
      <Dialog open={editEquipmentModalOpen} onOpenChange={setEditEquipmentModalOpen}>
        <DialogContent className="max-w-md p-6 bg-slate-50/90 border-none rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b-0 space-y-0 shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🔧</span>
              <div>
                <DialogTitle className="text-xl font-bold text-slate-800">
                  Editar Equipamento
                </DialogTitle>
                <p className="text-xs text-slate-400 font-medium">
                  Ajuste os parâmetros do equipamento selecionado
                </p>
              </div>
            </div>
            <DialogClose asChild>
              <button
                className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogClose>
          </DialogHeader>

          <form className="space-y-4 pt-1 overflow-y-auto flex-1 pr-1">
            <Label className="text-xs font-bold text-slate-700">Potência (W)</Label>
            <Input
              type="number"
              value={editPower}
              onChange={(e) => setEditPower(e.target.value)}
              className="h-10 text-xs rounded-xl mt-1"
              placeholder="Ex: 1500"
            />

            <Label className="text-xs font-bold text-slate-700 mt-4">Tensão (V)</Label>
            <div className="w-full">
                          <Select
                            value={editVoltage}
                            onValueChange={setEditVoltage}
                          >
                            <SelectTrigger className="h-9 text-xs font-medium">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="127">127V</SelectItem>
                              <SelectItem value="220">220V</SelectItem>
                              <SelectItem value="380">380V</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

            <Label className="text-xs font-bold text-slate-700 mt-4">
              Circuito Dedicado
            </Label>
            <Checkbox
                          checked={editDedicated}
                          onCheckedChange={(checked) => setEditDedicated(typeof checked === "boolean" ? checked : false)}
                          className="mt-0.5"
                        />

            <div className="pt-2 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={closeEditEquipmentModal}
                className="rounded-full h-11 px-6 bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleUpdateEquipment}
                className="rounded-full h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
              >
                Salvar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { STATUS_LABELS, POINT_TYPES } from "@/lib/format";
import { generateBudgetFromProject } from "@/lib/budget-engine";
import { calculateCircuits, calculateTotalPowerW, CircuitSizingKey } from "@/lib/circuit-calculator";
import { RoomConfigData } from "@/components/project/ConfigureRoomDialog";
import { SupplyResponsibility } from "@/lib/project-takeoff";

export function useProjectDetail(id: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);
  const [activeStep, setActiveStep] = useState("ambientes");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);

  const storageKey = `project_circuit_sizings_${id}`;
  const [circuitSizingMap, setCircuitSizingMap] = useState<Record<string, CircuitSizingKey>>({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          setCircuitSizingMap(JSON.parse(saved));
        } catch {}
      }
    }
  }, [storageKey]);

  const handleSizingChange = (newMap: Record<string, CircuitSizingKey>) => {
    setCircuitSizingMap(newMap);
    qc.invalidateQueries({ queryKey: ["project", id] });
  };

  // Queries
  const project = useQuery({
    queryKey: ["project", id],
    queryFn: async () => (await supabase.from("projects").select("*, clients(*)").eq("id", id).single()).data,
  });

  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const data = (await supabase.from("profiles").select("*").maybeSingle()).data;
      if (!data) return null;
      let crea_cft = "";
      if (typeof window !== "undefined") {
        crea_cft = localStorage.getItem("profile_crea_cft") || "";
      }
      return {
        ...data,
        crea_cft: (data as any).crea_cft || crea_cft,
      };
    },
  });

  const clients = useQuery({
    queryKey: ["clients-lite"],
    queryFn: async () => (await supabase.from("clients").select("id,name").order("name")).data ?? [],
  });

  const rooms = useQuery({
    queryKey: ["rooms", id],
    queryFn: async () => (await supabase.from("rooms").select("*").eq("project_id", id).order("created_at")).data ?? [],
  });

  const points = useQuery({
    queryKey: ["points", id],
    queryFn: async () => (await supabase.from("electrical_points").select("*").eq("project_id", id).order("created_at")).data ?? [],
  });

  const catalogMaterials = useQuery({
    queryKey: ["materials"],
    queryFn: async () => (await supabase.from("materials").select("*")).data ?? [],
  });

  const catalogServices = useQuery({
    queryKey: ["services"],
    queryFn: async () => (await supabase.from("services").select("*")).data ?? [],
  });

  const budgets = useQuery({
    queryKey: ["project-budgets", id],
    queryFn: async () => (await supabase.from("budgets").select("*").eq("project_id", id).order("created_at", { ascending: false })).data ?? [],
  });

  const historyLogs = useQuery({
    queryKey: ["project-history", id],
    queryFn: async () => (await supabase.from("project_history").select("*").eq("project_id", id).order("created_at", { ascending: false })).data ?? [],
  });

  const reloadProjectData = () => {
    qc.invalidateQueries({ queryKey: ["project", id] });
    qc.invalidateQueries({ queryKey: ["rooms", id] });
    qc.invalidateQueries({ queryKey: ["points", id] });
    qc.invalidateQueries({ queryKey: ["project-history", id] });
  };

  // Mutations
  const updateProjectDetails = useMutation({
    mutationFn: async (payload: any) => {
      const { error } = await supabase.from("projects").update({
        name: payload.name,
        client_id: payload.client_id || null,
        property_type: payload.property_type,
        supply_type: payload.supply_type,
        voltage: payload.voltage,
        address: payload.address || null,
        description: payload.description || null,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      reloadProjectData();
      setEditOpen(false);
      toast.success("Dados do projeto atualizados!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteProjectDetails = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      toast.success("Projeto excluído!");
      navigate({ to: "/projects" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addRoom = useMutation({
    mutationFn: async (data: RoomConfigData) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const { data: room, error } = await supabase.from("rooms").insert({
        name: data.name,
        area: data.area ?? null,
        project_id: id,
        user_id: user.id,
      }).select("id").single();

      if (error || !room) throw error ?? new Error("Erro ao criar ambiente.");

      const pointsToInsert: any[] = [];

      if (data.lightsCount && data.lightsCount > 0) {
        const lType = data.lightType || "iluminacao";
        const lLabel = POINT_TYPES.find((t) => t.value === lType)?.label ?? "Iluminação";
        pointsToInsert.push({
          project_id: id,
          room_id: room.id,
          user_id: user.id,
          point_type: lType,
          name: `${lLabel} (${data.name})`,
          quantity: data.lightsCount,
          power_w: 100,
          voltage: "127",
          notes: "shared",
        });
      }

      if (data.outletsCount && data.outletsCount > 0) {
        const oType = data.outletType || "tug";
        const oLabel = POINT_TYPES.find((t) => t.value === oType)?.label ?? "Tomada";
        const lowerName = data.name.toLowerCase();
        const isKitchenOrService =
          lowerName.includes("cozinha") ||
          lowerName.includes("serviço") ||
          lowerName.includes("lavanderia") ||
          lowerName.includes("copa");

        let defaultPower = 100;
        let defaultVoltage = "127";
        let defaultDedicated = "shared";

        if (oType === "chuveiro") {
          defaultPower = 5500;
          defaultVoltage = "220";
          defaultDedicated = "dedicated";
        } else if (oType === "ar_condicionado") {
          defaultPower = 1400;
          defaultVoltage = "220";
          defaultDedicated = "dedicated";
        } else if (oType === "cooktop") {
          defaultPower = 3500;
          defaultVoltage = "220";
          defaultDedicated = "dedicated";
        } else if (oType === "forno") {
          defaultPower = 2000;
          defaultVoltage = "220";
          defaultDedicated = "dedicated";
        } else if (isKitchenOrService && oType === "tug") {
          defaultPower = 600;
        }

        pointsToInsert.push({
          project_id: id,
          room_id: room.id,
          user_id: user.id,
          point_type: oType,
          name: `${oLabel} (${data.name})`,
          quantity: data.outletsCount,
          power_w: defaultPower,
          voltage: defaultVoltage,
          notes: defaultDedicated,
        });
      }

      if (pointsToInsert.length > 0) {
        await supabase.from("electrical_points").insert(pointsToInsert);
      }

      await supabase.from("project_history").insert({
        user_id: user.id,
        project_id: id,
        action: "ambiente_criado",
        details: `Ambiente "${data.name}" ${data.area ? `(${data.area}m²)` : ""} adicionado.`,
      });
    },
    onSuccess: () => {
      reloadProjectData();
      toast.success("Ambiente e pontos elétricos criados com sucesso!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateRoom = useMutation({
    mutationFn: async ({ rid, data }: { rid: string; data: { name: string; area?: number } }) => {
      const { error } = await supabase.from("rooms").update({
        name: data.name,
        area: data.area ?? null,
      }).eq("id", rid);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rooms", id] });
      toast.success("Ambiente atualizado");
    },
  });

  const delRoom = useMutation({
    mutationFn: async (rid: string) => {
      await supabase.from("electrical_points").delete().eq("room_id", rid);
      await supabase.from("rooms").delete().eq("id", rid);
    },
    onSuccess: () => {
      reloadProjectData();
      toast.success("Cômodo e seus pontos foram excluídos com sucesso.");
    },
  });

  const addPoint = useMutation({
    mutationFn: async ({ roomId, point_type, quantity, name, power_w, voltage, notes }: { roomId: string; point_type: string; quantity: number; name: string; power_w: string; voltage?: string; notes?: string }) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const label = POINT_TYPES.find((t) => t.value === point_type)?.label ?? point_type;
      const { error } = await supabase.from("electrical_points").insert({
        project_id: id,
        room_id: roomId,
        user_id: user.id,
        point_type,
        name: name || label,
        quantity: Number(quantity) || 1,
        power_w: power_w ? Number(power_w) : null,
        voltage: voltage || "127",
        notes: notes || "shared",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["points", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updatePoint = useMutation({
    mutationFn: async ({ pid, patch }: { pid: string; patch: any }) => {
      const { error } = await supabase.from("electrical_points").update(patch).eq("id", pid);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["points", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delPoint = useMutation({
    mutationFn: async (pid: string) => {
      await supabase.from("electrical_points").delete().eq("id", pid);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["points", id] }),
  });

  const setStatus = useMutation({
    mutationFn: async (status: string) => {
      const user = (await supabase.auth.getUser()).data.user!;
      await supabase.from("projects").update({ status }).eq("id", id);
      await supabase.from("project_history").insert({
        user_id: user.id,
        project_id: id,
        action: "status_alterado",
        details: `Status alterado para "${STATUS_LABELS[status] ?? status}".`,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project", id] });
      qc.invalidateQueries({ queryKey: ["project-history", id] });
    },
  });

  const handleGenerateBudget = async (config: {
    defaultMode: SupplyResponsibility;
    itemOverrides: Record<string, SupplyResponsibility>;
    circuitSizingMap?: Record<string, CircuitSizingKey>;
    services?: any;
    serviceType?: any;
    checklist?: any;
    manual?: any;
  }) => {
    if (!points.data || points.data.length === 0) return toast.error("Adicione pontos elétricos antes.");
    setGenerating(true);
    try {
      const budgetId = await generateBudgetFromProject(id, {
        ...config,
        circuitSizingMap: config.circuitSizingMap || circuitSizingMap,
      });
      toast.success("Orçamento gerado com sucesso!");
      qc.invalidateQueries({ queryKey: ["project-history", id] });
      qc.invalidateQueries({ queryKey: ["project-budgets", id] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const openEditModal = () => {
    const p = project.data;
    if (!p) return;
    setEditForm({
      name: p.name ?? "",
      client_id: p.client_id ?? "",
      property_type: p.property_type ?? "residencial",
      supply_type: p.supply_type ?? "monofasico",
      voltage: p.voltage ?? "127",
      address: p.address ?? "",
      description: p.description ?? "",
    });
    setEditOpen(true);
  };

  // Calculations
  const p = project.data;
  const roomList = rooms.data ?? [];
  const rawPointList = points.data ?? [];

  const validRoomIds = new Set(roomList.map((r) => r.id));
  const validPointList = rawPointList.filter((pt) => !pt.room_id || validRoomIds.has(pt.room_id));

  const pointCount = validPointList.reduce((s, x) => s + (x.quantity ?? 0), 0);

  const totalPowerW = calculateTotalPowerW(validPointList);
  const projVoltage = Number(p?.voltage === "127/220" ? 220 : p?.voltage || 220);
  const totalCurrentA = totalPowerW / (projVoltage * 0.92);
  const suggestedMainBreaker = [20, 25, 32, 40, 50, 63, 70, 80, 100].find((b) => b >= totalCurrentA) || 100;

  const calculatedCircuits = calculateCircuits(
    validPointList,
    projVoltage,
    p?.supply_type || "monofasico",
    circuitSizingMap
  );

  return {
    id,
    p,
    profile: profile.data,
    clients: clients.data ?? [],
    roomList,
    validPointList,
    calculatedCircuits,
    catalogMaterials: catalogMaterials.data ?? [],
    catalogServices: catalogServices.data ?? [],
    budgets: budgets.data ?? [],
    historyLogs: historyLogs.data ?? [],
    pointCount,
    totalPowerW,
    projVoltage,
    totalCurrentA,
    suggestedMainBreaker,
    generating,
    activeStep,
    setActiveStep,
    editOpen,
    setEditOpen,
    editForm,
    setEditForm,
    handleSizingChange,
    updateProjectDetails,
    deleteProjectDetails,
    addRoom,
    updateRoom,
    delRoom,
    addPoint,
    updatePoint,
    delPoint,
    setStatus,
    handleGenerateBudget,
    openEditModal,
    reloadProjectData,
  };
}
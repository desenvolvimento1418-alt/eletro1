import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { brl } from "@/lib/format";
import { recalcBudgetTotals } from "@/lib/budget-engine";
import { createBudgetVersion } from "@/lib/budget-lifecycle";
import { generateProjectTakeoff } from "@/lib/project-takeoff";

const ALLOWED_BUDGET_COLUMNS = [
  "title",
  "client_id",
  "status",
  "validity_days",
  "payment_terms",
  "observations",
  "discount_type",
  "discount_value",
  "extra_cost",
  "extra_cost_label",
  "materials_total",
  "services_total",
  "grand_total",
  "sent_at",
  "approved_at",
  "version",
  "kind",
  "project_id",
];

const UUID_COLUMNS = ["client_id", "project_id"];
const NUMERIC_COLUMNS = [
  "validity_days",
  "discount_value",
  "extra_cost",
  "materials_total",
  "services_total",
  "grand_total",
  "version",
];

export function useBudgetDetail(id: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [addOpen, setAddOpen] = useState<null | "material" | "service" | "custom">(null);
  const [editHeaderOpen, setEditHeaderOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    ref_id: "",
    description: "",
    quantity: 1,
    unit: "un",
    unit_price: 0,
  });
  const [editHeaderForm, setEditHeaderForm] = useState({
    title: "",
    client_id: "",
    status: "",
    validity_days: 15,
  });

  const [shoppingListOpen, setShoppingListOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [warrantyOpen, setWarrantyOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [showCalculationMemory, setShowCalculationMemory] = useState(false);

  const budget = useQuery({
    queryKey: ["budget", id],
    queryFn: async () =>
      (
        await supabase
          .from("budgets")
          .select("*, clients(*), projects(name)")
          .eq("id", id)
          .single()
      ).data,
  });

  const clients = useQuery({
    queryKey: ["clients-lite"],
    queryFn: async () => (await supabase.from("clients").select("id,name").order("name")).data ?? [],
  });

  const items = useQuery({
    queryKey: ["budget-items", id],
    queryFn: async () =>
      (
        await supabase
          .from("budget_items")
          .select("*")
          .eq("budget_id", id)
          .order("sort_order")
      ).data ?? [],
  });

  const project = useQuery({
    queryKey: ["budget-project", budget.data?.project_id],
    enabled: !!budget.data?.project_id,
    queryFn: async () =>
      (
        await supabase
          .from("projects")
          .select("*")
          .eq("id", budget.data!.project_id)
          .single()
      ).data,
  });

  const projectRooms = useQuery({
    queryKey: ["budget-project-rooms", budget.data?.project_id],
    enabled: !!budget.data?.project_id,
    queryFn: async () =>
      (
        await supabase
          .from("rooms")
          .select("*")
          .eq("project_id", budget.data!.project_id)
      ).data ?? [],
  });

  const projectPoints = useQuery({
    queryKey: ["budget-project-points", budget.data?.project_id],
    enabled: !!budget.data?.project_id,
    queryFn: async () =>
      (
        await supabase
          .from("electrical_points")
          .select("*")
          .eq("project_id", budget.data!.project_id)
      ).data ?? [],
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

  const mats = useQuery({
    queryKey: ["mat-lite"],
    queryFn: async () => (await supabase.from("materials").select("*").order("name")).data ?? [],
  });

  const svcs = useQuery({
    queryKey: ["svc-lite"],
    queryFn: async () => (await supabase.from("services").select("*").order("name")).data ?? [],
  });

  const b = budget.data;
  const locked =
    b &&
    [
      "enviado",
      "visualizado",
      "em_negociacao",
      "revisao_solicitada",
      "aprovado",
      "assinado",
      "finalizado",
      "concluido",
    ].includes(b.status);

  const updateBudget = useMutation({
    mutationFn: async (patch: any) => {
      const cleanPatch: Record<string, any> = {};
      for (const k of Object.keys(patch)) {
        if (!ALLOWED_BUDGET_COLUMNS.includes(k)) continue;
        let val = patch[k];
        if (val === undefined) continue;
        if (UUID_COLUMNS.includes(k)) {
          val = val && String(val).trim() !== "" ? val : null;
        } else if (NUMERIC_COLUMNS.includes(k)) {
          val = Number(val);
          if (isNaN(val)) val = 0;
        }
        cleanPatch[k] = val;
      }
      if (Object.keys(cleanPatch).length > 0) {
        const { error } = await supabase.from("budgets").update(cleanPatch as any).eq("id", id);
        if (error) throw error;
      }
      await recalcBudgetTotals(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", id] });
      qc.invalidateQueries({ queryKey: ["budget-items", id] });
      qc.invalidateQueries({ queryKey: ["budgets"] });
      setEditHeaderOpen(false);
      toast.success("Orçamento atualizado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteBudget = useMutation({
    mutationFn: async () => {
      await supabase.from("budget_items").delete().eq("budget_id", id);
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      toast.success("Orçamento excluído!");
      navigate({ to: "/budgets" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const duplicateBudget = useMutation({
    mutationFn: async () => {
      if (!b) return;
      const user = (await supabase.auth.getUser()).data.user!;
      const { data: newB, error: bErr } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          project_id: b.project_id || null,
          client_id: b.client_id || null,
          title: `${b.title} (Cópia)`,
          version: Number(b.version) + 1,
          status: "rascunho",
          kind: b.kind,
          materials_total: b.materials_total,
          services_total: b.services_total,
          grand_total: b.grand_total,
          discount_type: b.discount_type,
          discount_value: b.discount_value,
          extra_cost: b.extra_cost,
          extra_cost_label: b.extra_cost_label,
          payment_terms: b.payment_terms,
          observations: b.observations,
          validity_days: b.validity_days,
        })
        .select("id")
        .single();
      if (bErr || !newB) throw bErr ?? new Error("Erro ao duplicar orçamento.");
      if (items.data && items.data.length > 0) {
        const itemCopies = items.data.map((it) => ({
          user_id: user.id,
          budget_id: newB.id,
          item_kind: it.item_kind,
          ref_id: it.ref_id,
          description: it.description,
          unit: it.unit,
          quantity: it.quantity,
          unit_price: it.unit_price,
          total: it.total,
          origin: "manual",
          sort_order: it.sort_order,
          supplied_by: it.supplied_by,
        }));
        await supabase.from("budget_items").insert(itemCopies);
      }
      return newB.id;
    },
    onSuccess: (newId) => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success("Orçamento duplicado com sucesso!");
      if (newId) navigate({ to: "/budgets/$id", params: { id: newId } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createNewVersion = useMutation({
    mutationFn: async () => {
      if (!b) return;
      return await createBudgetVersion(id);
    },
    onSuccess: (newId) => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["budget-versions"] });
      toast.success("Nova versão criada. A versão anterior foi preservada no histórico.");
      if (newId) navigate({ to: "/budgets/$id", params: { id: newId } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updItem = useMutation({
    mutationFn: async ({ itemId, patch }: any) => {
      const { data: cur } = await supabase.from("budget_items").select("*").eq("id", itemId).single();
      const q = Number(patch.quantity ?? cur?.quantity ?? 0);
      const p = Number(patch.unit_price ?? cur?.unit_price ?? 0);
      const safeQ = isNaN(q) ? 0 : q;
      const safeP = isNaN(p) ? 0 : p;
      const { error } = await supabase
        .from("budget_items")
        .update({ ...patch, quantity: safeQ, unit_price: safeP, total: safeQ * safeP })
        .eq("id", itemId);
      if (error) throw error;
      await recalcBudgetTotals(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", id] });
      qc.invalidateQueries({ queryKey: ["budget-items", id] });
    },
  });

  const delItem = useMutation({
    mutationFn: async (itemId: string) => {
      await supabase.from("budget_items").delete().eq("id", itemId);
      await recalcBudgetTotals(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", id] });
      qc.invalidateQueries({ queryKey: ["budget-items", id] });
    },
  });

  const addItem = useMutation({
    mutationFn: async () => {
      if (!addOpen) return;
      const user = (await supabase.auth.getUser()).data.user!;
      let desc = addForm.description,
        unit = addForm.unit,
        price = Number(addForm.unit_price);
      let ref: string | null = null;
      if (addOpen === "material" && addForm.ref_id) {
        const m = mats.data?.find((x: any) => x.id === addForm.ref_id);
        if (m) {
          desc = m.name;
          unit = m.unit;
          price = Number(m.price);
          ref = m.id;
        }
      } else if (addOpen === "service" && addForm.ref_id) {
        const s = svcs.data?.find((x: any) => x.id === addForm.ref_id);
        if (s) {
          desc = s.name;
          unit = s.unit;
          price = Number(s.price);
          ref = s.id;
        }
      }
      if (!desc) throw new Error("Descrição é obrigatória");
      const q = Number(addForm.quantity || 1);
      const safeQ = isNaN(q) ? 1 : q;
      const safePrice = isNaN(price) ? 0 : price;
      const { error } = await supabase.from("budget_items").insert({
        user_id: user.id,
        budget_id: id,
        item_kind: addOpen,
        ref_id: ref,
        description: desc,
        unit,
        quantity: safeQ,
        unit_price: safePrice,
        total: safeQ * safePrice,
        origin: "manual",
      });
      if (error) throw error;
      await recalcBudgetTotals(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", id] });
      qc.invalidateQueries({ queryKey: ["budget-items", id] });
      setAddOpen(null);
      setAddForm({ ref_id: "", description: "", quantity: 1, unit: "un", unit_price: 0 });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const openEditHeader = () => {
    if (!b) return;
    setEditHeaderForm({
      title: b.title ?? "",
      client_id: b.client_id ?? "",
      status: b.status ?? "rascunho",
      validity_days: b.validity_days ?? 15,
    });
    setEditHeaderOpen(true);
  };

  const sendWhatsapp = () => {
    if (!b) return;
    const phone = b.clients?.whatsapp?.replace(/\D/g, "") || b.clients?.phone?.replace(/\D/g, "") || "";
    const msg = `Olá, ${b.clients?.name ?? ""}. Segue o orçamento *${b.title}*. Valor total: *${brl(b.grand_total)}*.`;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  const budgetMaterials = (items.data ?? []).filter((it) => it.item_kind === "material");
  const electricianMaterials = budgetMaterials.filter((it) => (it.supplied_by ?? "electrician") === "electrician");
  const clientMaterials = budgetMaterials.filter((it) => it.supplied_by === "client");

  // A lista de materiais da obra é técnica e independente da cobrança do orçamento.
  // Se o orçamento não tiver materiais persistidos (ex.: materiais por conta do cliente),
  // reconstruímos o resultado diretamente do levantamento/projeto.
  const technicalTakeoff =
    project.data && projectRooms.data && projectPoints.data
      ? generateProjectTakeoff(
          project.data,
          projectRooms.data,
          projectPoints.data,
          mats.data ?? [],
          svcs.data ?? [],
          {
            defaultMode: "electrician",
            serviceType: project.data.service_type,
            checklist: project.data.checklist ?? {},
            manual: (project.data.checklist as any)?.manual,
          }
        )
      : null;

  const technicalMaterials = (technicalTakeoff?.items ?? []).filter((it) => it.kind === "material");
  const shoppingListMaterials = technicalMaterials.length > 0 ? technicalMaterials : budgetMaterials;
  const technicalMaterialCount = shoppingListMaterials.length;
  const materials = budgetMaterials;

  const services = (items.data ?? []).filter((it) => it.item_kind === "service");
  const customs = (items.data ?? []).filter((it) => it.item_kind === "custom");

  const buildShoppingListText = () => {
    let text = `📦 *LISTA DE MATERIAIS PARA COMPRA / COTAÇÃO*\n`;
    text += `Obra: ${b?.projects?.name || b?.title}\n`;
    text += `Cliente: ${b?.clients?.name || "—"}\n\n`;
    if (shoppingListMaterials.length === 0) {
      text += `Nenhum material na lista.`;
    } else {
      shoppingListMaterials.forEach((m, idx) => {
        text += `${idx + 1}. ${m.quantity} ${m.unit} — ${m.description}\n`;
      });
    }
    return text;
  };

  return {
    budget: b,
    clients: clients.data ?? [],
    items: items.data ?? [],
    profile: profile.data,
    mats: mats.data ?? [],
    svcs: svcs.data ?? [],
    locked: !!locked,
    addOpen,
    setAddOpen,
    editHeaderOpen,
    setEditHeaderOpen,
    addForm,
    setAddForm,
    editHeaderForm,
    setEditHeaderForm,
    shoppingListOpen,
    setShoppingListOpen,
    receiptOpen,
    setReceiptOpen,
    warrantyOpen,
    setWarrantyOpen,
    contractOpen,
    setContractOpen,
    showCalculationMemory,
    setShowCalculationMemory,
    materials,
    electricianMaterials,
    clientMaterials,
    technicalMaterialCount,
    services,
    customs,
    updateBudget,
    deleteBudget,
    duplicateBudget,
    createNewVersion,
    updItem,
    delItem,
    addItem,
    openEditHeader,
    sendWhatsapp,
    buildShoppingListText,
  };
}

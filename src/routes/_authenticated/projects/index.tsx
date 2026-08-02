import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FinanceMiniSummary } from "@/components/finance/FinanceMiniSummary";
import { useFinanceOverview } from "@/hooks/useFinanceOverview";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Search, ChevronRight, FolderKanban, Pencil, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { feedback } from "@/lib/feedback";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { EmptyState } from "@/components/ui/state-view";
import { Fab } from "@/components/ui/fab";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";
import { InteractiveCard } from "@/components/ui/interactive-card";
import { PROPERTY_TYPES, STATUS_LABELS, dateBR, brl } from "@/lib/format";

const PROGRESS_BY_STATUS: Record<string, number> = {
  rascunho: 10,
  levantamento: 25,
  dimensionamento: 45,
  orcamento: 60,
  aprovado: 70,
  em_execucao: 85,
  finalizado: 100,
  concluido: 100,
  cancelado: 0,
};

const AWAITING_BUDGET_STATUS = ["enviado", "visualizado", "pendente", "em_negociacao", "revisao_solicitada"];


export const Route = createFileRoute("/_authenticated/projects/")({
  head: () => ({ meta: [{ title: "Projetos — Ajuda Eletricista Pro" }, { name: "description", content: "Seus projetos elétricos." }] }),
  component: ProjectsPage,
});

type ProjectForm = {
  id?: string;
  name: string;
  client_id: string;
  property_type: string;
  supply_type: string;
  voltage: string;
  address: string;
  description: string;
};

const EMPTY_FORM: ProjectForm = {
  name: "",
  client_id: "",
  property_type: "residencial",
  supply_type: "monofasico",
  voltage: "127",
  address: "",
  description: "",
};

function ProjectsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const financeOverview = useFinanceOverview();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [open, setOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectForm | null>(null);

  const { data: projects, isLoading: loadingProjects, refetch: refetchProjects } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*, clients(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  // Photo thumbnails shown on each project row
  const { data: photos } = useQuery({
    queryKey: ["project-photos", "strip"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_photos")
        .select("id, project_id, photo_url, caption, created_at")
        .not("project_id", "is", null)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Erro ao buscar fotos dos projetos:", error);
        return [] as any[];
      }
      return (data ?? []) as any[];
    },
  });

  const photosByProject = (photos ?? []).reduce((acc: Record<string, any[]>, ph: any) => {
    (acc[ph.project_id] ||= []).push(ph);
    return acc;
  }, {});

  const { data: clients } = useQuery({
    queryKey: ["clients-lite"],
    queryFn: async () => (await supabase.from("clients").select("id,name").order("name")).data ?? [],
  });

  const { data: budgets } = useQuery({
    queryKey: ["budgets-lite-projects"],
    queryFn: async () =>
      (await supabase.from("budgets").select("id,project_id,status,grand_total")).data ?? [],
  });

  const { data: works } = useQuery({
    queryKey: ["works-lite-projects"],
    queryFn: async () =>
      (await supabase.from("work_schedules").select("id,project_id,status,scheduled_date")).data ?? [],
  });



  const saveProject = useMutation({
    mutationFn: async (payload: ProjectForm) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const dataToSave = {
        name: payload.name,
        client_id: payload.client_id || null,
        property_type: payload.property_type,
        supply_type: payload.supply_type,
        voltage: payload.voltage,
        address: payload.address || null,
        description: payload.description || null,
        user_id: user.id,
      };

      if (payload.id) {
        const { error } = await supabase.from("projects").update(dataToSave).eq("id", payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("projects").insert({
          ...dataToSave,
          status: "levantamento",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setOpen(false);
      setEditingProject(null);
      toast.success(editingProject?.id ? "Projeto atualizado" : "Projeto criado");
    },
    onError: (e: any) => feedback.error(e),
  });

  const cloneProject = useMutation({
    mutationFn: async (proj: any) => {
      const user = (await supabase.auth.getUser()).data.user!;
      
      // 1. Criar novo projeto
      const { data: newProj, error: pErr } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          name: `${proj.name} (Cópia)`,
          client_id: proj.client_id || null,
          property_type: proj.property_type,
          supply_type: proj.supply_type,
          voltage: proj.voltage,
          address: proj.address || null,
          description: proj.description || null,
          status: "levantamento",
        })
        .select("id")
        .single();

      if (pErr || !newProj) throw pErr ?? new Error("Falha ao clonar projeto.");

      // 2. Buscar e copiar cômodos
      const { data: origRooms } = await supabase.from("rooms").select("*").eq("project_id", proj.id);
      if (origRooms && origRooms.length > 0) {
        for (const r of origRooms) {
          const { data: newRoom, error: rErr } = await supabase
            .from("rooms")
            .insert({
              user_id: user.id,
              project_id: newProj.id,
              name: r.name,
              area: r.area,
              notes: r.notes,
            })
            .select("id")
            .single();

          if (rErr || !newRoom) continue;

          // Copiar pontos do cômodo
          const { data: origPoints } = await supabase
            .from("electrical_points")
            .select("*")
            .eq("room_id", r.id);

          if (origPoints && origPoints.length > 0) {
            const pointsToCopy = origPoints.map((pt) => ({
              user_id: user.id,
              project_id: newProj.id,
              room_id: newRoom.id,
              point_type: pt.point_type,
              name: pt.name,
              quantity: pt.quantity,
              power_w: pt.power_w,
              voltage: pt.voltage,
              notes: pt.notes,
            }));
            await supabase.from("electrical_points").insert(pointsToCopy);
          }
        }
      }

      await supabase.from("project_history").insert({
        user_id: user.id,
        project_id: newProj.id,
        action: "projeto_clonado",
        details: `Projeto clonado a partir de "${proj.name}".`,
      });

      return newProj.id;
    },
    onSuccess: (newId) => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      feedback.success("Projeto duplicado");
      navigate({ to: "/projects/$id", params: { id: newId } });
    },
    onError: (e: any) => feedback.error(e),
  });

  const deleteProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      feedback.deleted("Projeto");
    },
    onError: (e: any) => feedback.error(e),
  });

  const openNewProject = () => {
    setEditingProject(EMPTY_FORM);
    setOpen(true);
  };

  const openEditProject = (p: any) => {
    setEditingProject({
      id: p.id,
      name: p.name ?? "",
      client_id: p.client_id ?? "",
      property_type: p.property_type ?? "residencial",
      supply_type: p.supply_type ?? "monofasico",
      voltage: p.voltage ?? "127",
      address: p.address ?? "",
      description: p.description ?? "",
    });
    setOpen(true);
  };

  const list = projects ?? [];

  const budgetByProject = new Map<string, number>();
  for (const b of budgets ?? []) {
    if (!b.project_id) continue;
    budgetByProject.set(b.project_id, Math.max(budgetByProject.get(b.project_id) ?? 0, Number(b.grand_total || 0)));
  }
  const awaitingProjects = new Set(
    (budgets ?? [])
      .filter((b: any) => AWAITING_BUDGET_STATUS.includes(b.status) && b.project_id)
      .map((b: any) => b.project_id as string),
  );
  const scheduledProjects = new Set(
    (works ?? []).filter((w: any) => w.project_id && w.status === "agendada").map((w: any) => w.project_id as string),
  );

  const matchesTab = (p: any, tab: string) => {
    switch (tab) {
      case "em_andamento":
        return p.status === "em_execucao";
      case "agendados":
        return scheduledProjects.has(p.id);
      case "aguardando":
        return awaitingProjects.has(p.id) || ["orcamento", "enviado", "pendente"].includes(p.status);
      case "concluidos":
        return ["finalizado", "concluido"].includes(p.status);
      case "arquivados":
        return ["cancelado", "arquivado"].includes(p.status);
      default:
        return true;
    }
  };

  const term = q.trim().toLowerCase();
  const searched = list.filter((p) => {
    if (!term) return true;
    return [p.name, p.clients?.name, p.address, p.service_type, STATUS_LABELS[p.status] ?? p.status]
      .filter(Boolean)
      .some((v: string) => String(v).toLowerCase().includes(term));
  });

  const TABS = [
    { id: "todos", label: "Todos" },
    { id: "em_andamento", label: "Em andamento" },
    { id: "agendados", label: "Agendados" },
    { id: "aguardando", label: "Aguardando aprovação" },
    { id: "concluidos", label: "Concluídos" },
    { id: "arquivados", label: "Arquivados" },
  ];

  const filtered = searched.filter((p) => matchesTab(p, statusFilter));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FolderKanban className="h-5 w-5 shrink-0 text-primary" /> Projetos
          </h1>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">Acompanhe seus levantamentos e obras.</p>
        </div>
        <Button onClick={openNewProject} className="shrink-0">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Novo projeto</span>
        </Button>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar cliente, projeto, endereço…"
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {TABS.map((tab) => {
            const count = searched.filter((p) => matchesTab(p, tab.id)).length;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition-colors ${
                  statusFilter === tab.id
                    ? "bg-primary font-medium text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-muted"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {loadingProjects ? (
        <CardListSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Nenhum projeto encontrado"
          description={term ? "Tente ajustar a busca ou os filtros aplicados." : "Crie seu primeiro projeto para começar a organizar suas obras."}
          actionLabel="Novo projeto"
          onAction={openNewProject}
          icon={FolderKanban}
        />
      ) : (
      <PullToRefresh onRefresh={() => refetchProjects()}>
      <div className="stagger-list grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((p) => {
          const progress = PROGRESS_BY_STATUS[p.status] ?? 20;
          const value = budgetByProject.get(p.id) ?? 0;
          const pics = photosByProject[p.id] ?? [];
          return (
            <InteractiveCard
              key={p.id}
              className="overflow-hidden hover:border-primary"
              ariaLabel={`Projeto ${p.name}`}
              actions={[
                { label: "Abrir projeto", onSelect: () => navigate({ to: "/projects/$id", params: { id: p.id } }) },
                { label: "Central da Obra", onSelect: () => navigate({ to: "/work-hub/$id", params: { id: p.id }, search: { kind: "project" as const } }) },
                { label: "Editar", onSelect: () => openEditProject(p) },
                { label: "Duplicar", onSelect: () => cloneProject.mutate(p) },
                { label: "Excluir", destructive: true, onSelect: () => { if (confirm("Excluir este projeto?")) deleteProject.mutate(p.id); } },
              ]}
            >
              <CardContent className="space-y-3 p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{p.clients?.name ?? "Sem cliente"}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.name}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-[10px] font-medium text-secondary-foreground">
                    {STATUS_LABELS[p.status] ?? p.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="rounded-md bg-muted px-1.5 py-0.5">
                    {PROPERTY_TYPES.find((t) => t.value === p.property_type)?.label ?? p.property_type}
                  </span>
                  {p.service_type && <span className="rounded-md bg-muted px-1.5 py-0.5">{p.service_type}</span>}
                  <span>{dateBR(p.created_at)}</span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="text-[11px] text-muted-foreground">{progress}% concluído</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-primary">{brl(value)}</p>
                </div>

                {pics.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    {pics.slice(0, 4).map((ph: any) => (
                      <img
                        key={ph.id}
                        src={ph.photo_url}
                        alt={ph.caption || `Foto da obra ${p.name}`}
                        loading="lazy"
                        className="h-9 w-9 rounded-md border bg-muted object-cover"
                      />
                    ))}
                    <span className="text-[10px] font-semibold text-muted-foreground">📷 {pics.length}</span>
                  </div>
                )}

                <FinanceMiniSummary finance={financeOverview.data?.byProject.get(p.id) ?? null} />

                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={() => navigate({ to: "/work-hub/$id", params: { id: p.id }, search: { kind: "project" as const } })}
                >
                  🏗 Central da Obra <ChevronRight className="h-4 w-4" />
                </Button>

                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}
                  >
                    Abrir projeto <ChevronRight className="h-4 w-4" />
                  </Button>
                  <div className="flex shrink-0 items-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Central da Obra"
                      onClick={() => navigate({ to: "/work-hub/$id", params: { id: p.id }, search: { kind: "project" as const } })}
                    >
                      🏗
                    </Button>
                    <Button size="icon" variant="ghost" title="Duplicar projeto" disabled={cloneProject.isPending} onClick={() => cloneProject.mutate(p)}>
                      <Copy className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Editar projeto" onClick={() => openEditProject(p)}>
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Excluir projeto"
                      onClick={() => {
                        if (confirm(`Excluir o projeto "${p.name}"? Todos os ambientes, pontos e orçamentos vinculados podem ser afetados.`)) {
                          deleteProject.mutate(p.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </InteractiveCard>
          );
        })}
      </div>
      </PullToRefresh>
      )}

      <Fab label="Novo Projeto" onClick={openNewProject} />




      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProject?.id ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          </DialogHeader>
          {editingProject && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProject.mutate(editingProject);
              }}
              className="space-y-3"
            >
              <div>
                <Label>Nome*</Label>
                <Input
                  required
                  value={editingProject.name}
                  onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value })}
                  placeholder="Ex.: Residência João Silva"
                />
              </div>
              <div>
                <Label>Cliente</Label>
                <Select
                  value={editingProject.client_id}
                  onValueChange={(v) => setEditingProject({ ...editingProject, client_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={clients?.length ? "Selecione…" : "Cadastre um cliente primeiro"} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tipo de imóvel</Label>
                  <Select
                    value={editingProject.property_type}
                    onValueChange={(v) => setEditingProject({ ...editingProject, property_type: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Fornecimento</Label>
                  <Select
                    value={editingProject.supply_type}
                    onValueChange={(v) => setEditingProject({ ...editingProject, supply_type: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monofasico">Monofásico</SelectItem>
                      <SelectItem value="bifasico">Bifásico</SelectItem>
                      <SelectItem value="trifasico">Trifásico</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tensão (V)</Label>
                  <Select
                    value={editingProject.voltage}
                    onValueChange={(v) => setEditingProject({ ...editingProject, voltage: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="127">127 V</SelectItem>
                      <SelectItem value="220">220 V</SelectItem>
                      <SelectItem value="127/220">127/220 V</SelectItem>
                      <SelectItem value="380">380 V</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Endereço da obra</Label>
                  <Input
                    value={editingProject.address}
                    onChange={(e) => setEditingProject({ ...editingProject, address: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea
                  rows={2}
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saveProject.isPending}>
                  {saveProject.isPending ? "Salvando…" : editingProject.id ? "Salvar alterações" : "Criar projeto"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
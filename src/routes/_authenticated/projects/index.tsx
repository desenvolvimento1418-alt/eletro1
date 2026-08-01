import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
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
import { PROPERTY_TYPES, STATUS_LABELS, dateBR } from "@/lib/format";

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
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [open, setOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectForm | null>(null);

  const { data: projects } = useQuery({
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
    onError: (e: any) => toast.error(e.message),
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
      toast.success("Projeto duplicado com sucesso!");
      navigate({ to: "/projects/$id", params: { id: newId } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projeto excluído");
    },
    onError: (e: any) => toast.error(e.message),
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

  const filtered = list.filter((p) => {
    const matchesQ = p.name.toLowerCase().includes(q.toLowerCase()) || (p.clients?.name && p.clients.name.toLowerCase().includes(q.toLowerCase()));
    const matchesStatus = statusFilter === "todos" || p.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FolderKanban className="h-6 w-6 text-primary" /> Projetos
          </h1>
          <p className="text-sm text-muted-foreground">Acompanhe seus levantamentos elétricos e obras em andamento.</p>
        </div>
        <Button onClick={openNewProject}><Plus className="h-4 w-4" />Novo projeto</Button>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome do projeto ou cliente…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {[
            { id: "todos", label: "Todos", count: list.length },
            { id: "levantamento", label: "Levantamento", count: list.filter((x) => x.status === "levantamento" || x.status === "rascunho").length },
            { id: "dimensionamento", label: "Dimensionamento", count: list.filter((x) => x.status === "dimensionamento").length },
            { id: "orcamento", label: "Orçamento", count: list.filter((x) => x.status === "orcamento" || x.status === "enviado").length },
            { id: "em_execucao", label: "Em Execução", count: list.filter((x) => x.status === "em_execucao" || x.status === "aprovado").length },
            { id: "finalizado", label: "Finalizados", count: list.filter((x) => x.status === "finalizado").length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${
                statusFilter === tab.id
                  ? "bg-primary text-primary-foreground font-medium"
                  : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 && (
          <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Nenhum projeto encontrado para estes filtros.</CardContent></Card>
        )}
        {filtered.map((p) => (
          <Card key={p.id} className="hover:border-primary transition-colors">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}
              >
                <div className="font-semibold truncate hover:underline">{p.name}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {p.clients?.name ?? "Sem cliente"} · {PROPERTY_TYPES.find((t) => t.value === p.property_type)?.label} · {dateBR(p.created_at)}
                </div>

                {(photosByProject[p.id]?.length ?? 0) > 0 && (
                  <div className="flex items-center gap-1.5 mt-2">
                    {photosByProject[p.id].slice(0, 4).map((ph: any) => (
                      <img
                        key={ph.id}
                        src={ph.photo_url}
                        alt={ph.caption || `Foto da obra ${p.name}`}
                        loading="lazy"
                        className="h-10 w-10 rounded-md object-cover border bg-muted"
                      />
                    ))}
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      📷 {photosByProject[p.id].length} foto{photosByProject[p.id].length > 1 ? "s" : ""}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs px-2.5 py-1 rounded-full bg-secondary font-medium mr-1">
                  {STATUS_LABELS[p.status] ?? p.status}
                </span>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Duplicar / Clonar projeto"
                  onClick={(e) => {
                    e.stopPropagation();
                    cloneProject.mutate(p);
                  }}
                  disabled={cloneProject.isPending}
                >
                  <Copy className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Editar projeto"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditProject(p);
                  }}
                >
                  <Pencil className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Excluir projeto"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Excluir o projeto "${p.name}"? Todos os ambientes, pontos e orçamentos vinculados podem ser afetados.`)) {
                      deleteProject.mutate(p.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate({ to: "/work-hub/$id", params: { id: p.id }, search: { kind: "project" as const } })}
                >
                  🏗 Central
                </Button>

                <ChevronRight
                  className="h-4 w-4 text-muted-foreground cursor-pointer"
                  onClick={() => navigate({ to: "/projects/$id", params: { id: p.id } })}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
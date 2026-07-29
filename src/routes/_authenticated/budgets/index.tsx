import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, FileText, ChevronRight, Search, DollarSign, CheckCircle2, Clock, Pencil, Trash2, Link2 } from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR, STATUS_LABELS } from "@/lib/format";
import { BudgetShareDialog } from "@/components/budget/BudgetShareDialog";

export const Route = createFileRoute("/_authenticated/budgets/")({
  head: () => ({ meta: [{ title: "Orçamentos — Ajuda Eletricista Pro" }] }),
  component: BudgetsPage,
});

type BudgetEditForm = {
  id: string;
  title: string;
  client_id: string;
  status: string;
};

function BudgetsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [shareBudget, setShareBudget] = useState<any | null>(null);
  const [form, setForm] = useState({ title: "", client_id: "" });
  const [editForm, setEditForm] = useState<BudgetEditForm>({ id: "", title: "", client_id: "", status: "rascunho" });
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");

  const budgets = useQuery({
    queryKey: ["budgets"],
    queryFn: async () =>
      (
        await supabase
          .from("budgets")
          .select("*, clients(name, phone, whatsapp, email)")
          .order("created_at", { ascending: false })
      ).data as any[],
  });

  const clients = useQuery({
    queryKey: ["clients-lite"],
    queryFn: async () => (await supabase.from("clients").select("id,name").order("name")).data ?? [],
  });

  const createQuick = useMutation({
    mutationFn: async () => {
      const user = (await supabase.auth.getUser()).data.user!;
      const { data, error } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          title: form.title || "Orçamento rápido",
          client_id: form.client_id || null,
          kind: "rapido",
          status: "rascunho",
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      setOpen(false);
      toast.success("Orçamento criado");
      navigate({ to: "/budgets/$id", params: { id } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const saveEdit = useMutation({
    mutationFn: async (payload: BudgetEditForm) => {
      const { error } = await supabase
        .from("budgets")
        .update({
          title: payload.title,
          client_id: payload.client_id || null,
          status: payload.status,
        })
        .eq("id", payload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      setEditOpen(false);
      toast.success("Orçamento atualizado!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteBudget = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("budget_items").delete().eq("budget_id", id);
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success("Orçamento excluído!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const openEditDialog = (b: any) => {
    setEditForm({
      id: b.id,
      title: b.title ?? "",
      client_id: b.client_id ?? "",
      status: b.status ?? "rascunho",
    });
    setEditOpen(true);
  };

  const list = budgets.data ?? [];

  // Métricas
  const totalApproved = list
    .filter((b) => b.status === "aprovado")
    .reduce((sum, b) => sum + Number(b.grand_total || 0), 0);
  const totalPending = list
    .filter((b) => ["enviado", "rascunho", "visualizado"].includes(b.status))
    .reduce((sum, b) => sum + Number(b.grand_total || 0), 0);
  const approvedCount = list.filter((b) => b.status === "aprovado").length;

  // Filtragem
  const filtered = list.filter((b) => {
    const matchesQ =
      b.title.toLowerCase().includes(q.toLowerCase()) ||
      (b.clients?.name && b.clients.name.toLowerCase().includes(q.toLowerCase()));
    const matchesStatus = statusFilter === "todos" || b.status === statusFilter;
    return matchesQ && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "aprovado":
        return <span className="text-xs px-2 py-0.5 rounded bg-success/20 text-success font-semibold">Aprovado</span>;
      case "visualizado":
        return <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary font-semibold">Visualizado</span>;
      case "enviado":
        return <span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">Enviado</span>;
      case "recusado":
      case "reprovado":
        return <span className="text-xs px-2 py-0.5 rounded bg-destructive/20 text-destructive font-semibold">Reprovado</span>;
      case "cancelado":
        return <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">Cancelado</span>;
      case "expirado":
        return <span className="text-xs px-2 py-0.5 rounded bg-warning/20 text-warning font-semibold">Expirado</span>;
      default:
        return <span className="text-xs px-2 py-0.5 rounded bg-secondary text-muted-foreground">Rascunho</span>;
    }
  };

  const count = (fn: (b: any) => boolean) => list.filter(fn).length;
  const tabs = [
    { id: "todos", label: "Todos", count: list.length },
    { id: "rascunho", label: "Rascunhos", count: count((x) => x.status === "rascunho") },
    { id: "enviado", label: "Enviados", count: count((x) => x.status === "enviado") },
    { id: "visualizado", label: "Visualizados", count: count((x) => x.status === "visualizado") },
    { id: "aprovado", label: "Aprovados", count: count((x) => x.status === "aprovado") },
    { id: "recusado", label: "Reprovados", count: count((x) => x.status === "recusado" || x.status === "reprovado") },
    { id: "expirado", label: "Expirados", count: count((x) => x.status === "expirado") },
    { id: "cancelado", label: "Cancelados", count: count((x) => x.status === "cancelado") },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Orçamentos</h1>
          <p className="text-sm text-muted-foreground">Propostas comerciais, orçamentos e listas de materiais.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Orçamento rápido
        </Button>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground uppercase">Aprovados / Vendas</div>
              <div className="text-xl font-bold text-success">{brl(totalApproved)}</div>
              <div className="text-[10px] text-muted-foreground">{approvedCount} orçamento(s)</div>
            </div>
            <CheckCircle2 className="h-6 w-6 text-success opacity-80" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground uppercase">Em Aberto / Propostas</div>
              <div className="text-xl font-bold text-primary">{brl(totalPending)}</div>
              <div className="text-[10px] text-muted-foreground">Em negociação</div>
            </div>
            <Clock className="h-6 w-6 text-primary opacity-80" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground uppercase">Total de Propostas</div>
              <div className="text-xl font-bold">{list.length}</div>
              <div className="text-[10px] text-muted-foreground">Registradas</div>
            </div>
            <DollarSign className="h-6 w-6 text-muted-foreground opacity-80" />
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título do orçamento ou nome do cliente…"
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {tabs.map((tab) => (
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

      {/* Lista de Orçamentos */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Nenhum orçamento encontrado. Crie um novo ou altere os filtros de busca.
            </CardContent>
          </Card>
        )}
        {filtered.map((b) => (
          <Card key={b.id} className="hover:border-primary transition-colors">
            <CardContent className="p-3 flex justify-between items-center gap-2">
              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => navigate({ to: "/budgets/$id", params: { id: b.id } })}
              >
                <div className="font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate hover:underline">{b.title}</span>
                  <span className="text-xs text-muted-foreground font-normal shrink-0">v{b.version}</span>
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {b.clients?.name ?? "Sem cliente vinculado"} · {dateBR(b.created_at)}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="text-right mr-2">
                  <div className="font-bold text-sm">{brl(b.grand_total)}</div>
                  <div className="mt-0.5">{getStatusBadge(b.status)}</div>
                </div>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Link para o cliente"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShareBudget(b);
                  }}
                >
                  <Link2 className="h-4 w-4 text-primary" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Editar orçamento"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditDialog(b);
                  }}
                >
                  <Pencil className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  title="Excluir orçamento"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Excluir o orçamento "${b.title}"?`)) {
                      deleteBudget.mutate(b.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                </Button>

                <ChevronRight
                  className="h-4 w-4 text-muted-foreground cursor-pointer"
                  onClick={() => navigate({ to: "/budgets/$id", params: { id: b.id } })}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modal Compartilhar Link do Cliente */}
      {shareBudget && (
        <BudgetShareDialog
          open={!!shareBudget}
          onOpenChange={(v) => !v && setShareBudget(null)}
          budget={shareBudget}
        />
      )}

      {/* Modal Criar Rápido */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Orçamento rápido</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createQuick.mutate();
            }}
            className="space-y-3"
          >
            <div>
              <Label>Título</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: Instalação 5 tomadas e chuveiro"
              />
            </div>
            <div>
              <Label>Cliente</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Opcional" />
                </SelectTrigger>
                <SelectContent>
                  {clients.data?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createQuick.isPending}>
                {createQuick.isPending ? "Criando…" : "Criar Orçamento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Editar Orçamento */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar informações do orçamento</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveEdit.mutate(editForm);
            }}
            className="space-y-3"
          >
            <div>
              <Label>Título do Orçamento*</Label>
              <Input
                required
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Cliente</Label>
              <Select value={editForm.client_id} onValueChange={(v) => setEditForm({ ...editForm, client_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clients.data?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["rascunho", "enviado", "visualizado", "aprovado", "recusado", "cancelado"].map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s] ?? s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saveEdit.isPending}>
                {saveEdit.isPending ? "Salvando…" : "Salvar Alterações"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
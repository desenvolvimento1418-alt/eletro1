import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Search, Pencil, Trash2, Phone, Mail, User, MessageCircle, Eye, FolderKanban, FileText, FolderPlus, FilePlus } from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR } from "@/lib/format";
import { feedback } from "@/lib/feedback";
import { CardListSkeleton } from "@/components/ui/skeletons";
import { EmptyState } from "@/components/ui/state-view";
import { Fab } from "@/components/ui/fab";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";

export const Route = createFileRoute("/_authenticated/clients")({
  head: () => ({ meta: [{ title: "Clientes — Ajuda Eletricista Pro" }, { name: "description", content: "Gerencie seus clientes." }] }),
  component: ClientsPage,
});

type Client = {
  id: string; name: string; phone?: string | null; whatsapp?: string | null;
  email?: string | null; document?: string | null; address?: string | null;
  city?: string | null; state?: string | null; notes?: string | null;
};

const EMPTY: Client = { id: "", name: "" };

function ClientsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client>(EMPTY);
  const [selectedClientHistory, setSelectedClientHistory] = useState<Client | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").order("name");
      if (error) throw error;
      return data as Client[];
    },
  });

  const clientProjects = useQuery({
    queryKey: ["client-projects", selectedClientHistory?.id],
    enabled: !!selectedClientHistory?.id,
    queryFn: async () => {
      return (await supabase.from("projects").select("*").eq("client_id", selectedClientHistory!.id).order("created_at", { ascending: false })).data ?? [];
    },
  });

  const clientBudgets = useQuery({
    queryKey: ["client-budgets", selectedClientHistory?.id],
    enabled: !!selectedClientHistory?.id,
    queryFn: async () => {
      return (await supabase.from("budgets").select("*").eq("client_id", selectedClientHistory!.id).order("created_at", { ascending: false })).data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async (c: Client) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const payload = { ...c, user_id: user.id };
      if (c.id) {
        const { error } = await supabase.from("clients").update(payload).eq("id", c.id);
        if (error) throw error;
      } else {
        const { id, ...rest } = payload;
        void id;
        const { error } = await supabase.from("clients").insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clients"] }); setOpen(false); feedback.saved("Cliente"); },
    onError: (e: any) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("clients").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["clients"] }); feedback.deleted("Cliente"); },
  });

  const createProjectForClient = useMutation({
    mutationFn: async (client: Client) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const { data, error } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          client_id: client.id,
          name: `Obra — ${client.name}`,
          property_type: "residencial",
          supply_type: "monofasico",
          voltage: "127",
          status: "levantamento",
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (projectId) => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      feedback.success("Projeto criado para o cliente");
      navigate({ to: "/projects/$id", params: { id: projectId } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createBudgetForClient = useMutation({
    mutationFn: async (client: Client) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const { data, error } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          client_id: client.id,
          title: `Orçamento Rápido — ${client.name}`,
          kind: "rapido",
          status: "rascunho",
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (budgetId) => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success("Orçamento rascunho criado!");
      navigate({ to: "/budgets/$id", params: { id: budgetId } });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const filtered = (data ?? []).filter((c) => {
    const query = q.toLowerCase();
    return (
      c.name.toLowerCase().includes(query) ||
      (c.phone && c.phone.includes(query)) ||
      (c.whatsapp && c.whatsapp.includes(query)) ||
      (c.document && c.document.includes(query)) ||
      (c.city && c.city.toLowerCase().includes(query))
    );
  });

  const openWhatsapp = (c: Client) => {
    const rawNumber = (c.whatsapp || c.phone || "").replace(/\D/g, "");
    if (!rawNumber) return toast.error("Cliente sem telefone ou WhatsApp cadastrado.");
    const formatted = rawNumber.startsWith("55") ? rawNumber : `55${rawNumber}`;
    window.open(`https://wa.me/${formatted}`, "_blank");
  };

  const totalApprovedForClient = (clientBudgets.data ?? [])
    .filter((b) => b.status === "aprovado")
    .reduce((sum, b) => sum + Number(b.grand_total || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6 text-primary" /> Clientes
          </h1>
          <p className="text-sm text-muted-foreground">Sua base de clientes, contatos e histórico de obras.</p>
        </div>
        <Button onClick={() => { setEditing(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" />Novo cliente</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por nome, telefone, cidade ou CPF/CNPJ…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {isLoading ? (
        <CardListSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Nenhum cliente encontrado"
          description={q ? "Tente buscar por outro nome, telefone ou cidade." : "Cadastre seu primeiro cliente para agilizar orçamentos e obras."}
          actionLabel="Novo cliente"
          onAction={() => { setEditing(EMPTY); setOpen(true); }}
          icon={User}
        />
      ) : (
      <PullToRefresh onRefresh={() => refetch()}>
      <div className="stagger-list grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Card key={c.id} className="press-effect hover:border-primary/50 hover:shadow-md transition">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold flex items-center gap-2 truncate">
                    <User className="h-4 w-4 text-primary shrink-0" />
                    <span className="truncate">{c.name}</span>
                  </div>
                  {c.phone && <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Phone className="h-3 w-3" />{c.phone}</div>}
                  {c.email && <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate"><Mail className="h-3 w-3 shrink-0" />{c.email}</div>}
                  {c.city && <div className="text-xs text-muted-foreground mt-0.5">{c.city}{c.state ? `/${c.state}` : ""}</div>}
                </div>

                <div className="flex gap-1 shrink-0">
                  <Button size="icon" variant="ghost" title="Ficha e histórico" onClick={() => setSelectedClientHistory(c)}>
                    <Eye className="h-4 w-4 text-primary" />
                  </Button>
                  {(c.whatsapp || c.phone) && (
                    <Button size="icon" variant="ghost" className="text-success hover:text-success hover:bg-success/10" title="Conversar no WhatsApp" onClick={() => openWhatsapp(c)}>
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" title="Editar cliente" onClick={() => { setEditing(c); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" title="Excluir cliente" onClick={() => { if (confirm(`Excluir ${c.name}?`)) del.mutate(c.id); }}><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" /></Button>
                </div>
              </div>

              {/* Botões de Ação Rápida no Card */}
              <div className="flex gap-2 pt-2 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-[11px] h-8 gap-1"
                  onClick={() => createProjectForClient.mutate(c)}
                  disabled={createProjectForClient.isPending}
                >
                  <FolderPlus className="h-3.5 w-3.5 text-primary" /> Criar Projeto
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-[11px] h-8 gap-1"
                  onClick={() => createBudgetForClient.mutate(c)}
                  disabled={createBudgetForClient.isPending}
                >
                  <FilePlus className="h-3.5 w-3.5 text-primary" /> Criar Orçamento
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      </PullToRefresh>
      )}

      <Fab label="Novo Cliente" onClick={() => { setEditing(EMPTY); setOpen(true); }} />

      {/* Modal Cadastro/Edição */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><span /></DialogTrigger>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing.id ? "Editar cliente" : "Novo cliente"}</DialogTitle></DialogHeader>
          <form
            onSubmit={(e) => { e.preventDefault(); save.mutate(editing); }}
            className="space-y-3"
          >
            <F label="Nome*" v={editing.name} onChange={(v) => setEditing({ ...editing, name: v })} required />
            <div className="grid grid-cols-2 gap-3">
              <F label="Telefone" v={editing.phone ?? ""} onChange={(v) => setEditing({ ...editing, phone: v })} />
              <F label="WhatsApp" v={editing.whatsapp ?? ""} onChange={(v) => setEditing({ ...editing, whatsapp: v })} placeholder="11999999999" />
            </div>
            <F label="E-mail" type="email" v={editing.email ?? ""} onChange={(v) => setEditing({ ...editing, email: v })} />
            <F label="CPF/CNPJ" v={editing.document ?? ""} onChange={(v) => setEditing({ ...editing, document: v })} />
            <F label="Endereço" v={editing.address ?? ""} onChange={(v) => setEditing({ ...editing, address: v })} />
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2"><F label="Cidade" v={editing.city ?? ""} onChange={(v) => setEditing({ ...editing, city: v })} /></div>
              <F label="UF" v={editing.state ?? ""} onChange={(v) => setEditing({ ...editing, state: v })} />
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Ficha & Histórico do Cliente */}
      <Dialog open={!!selectedClientHistory} onOpenChange={(o) => !o && setSelectedClientHistory(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Ficha do Cliente: {selectedClientHistory?.name}
            </DialogTitle>
          </DialogHeader>

          {selectedClientHistory && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/40 border">
                <div>
                  <span className="text-xs text-muted-foreground block">Telefone / Whats</span>
                  <span className="font-semibold">{selectedClientHistory.phone || selectedClientHistory.whatsapp || "—"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">CPF / CNPJ</span>
                  <span className="font-semibold">{selectedClientHistory.document || "—"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Total Aprovado / Vendas</span>
                  <span className="font-bold text-success">{brl(totalApprovedForClient)}</span>
                </div>
              </div>

              {selectedClientHistory.notes && (
                <div className="p-2.5 rounded bg-muted/30 border text-xs">
                  <span className="font-bold text-foreground block mb-0.5">Observações:</span>
                  <p className="text-muted-foreground">{selectedClientHistory.notes}</p>
                </div>
              )}

              {/* Botões de Ação Direta na Ficha */}
              <div className="flex gap-2 p-2 bg-primary/5 border border-primary/20 rounded-lg">
                <Button
                  size="sm"
                  onClick={() => {
                    const c = selectedClientHistory;
                    setSelectedClientHistory(null);
                    createProjectForClient.mutate(c);
                  }}
                  className="flex-1 text-xs gap-1.5"
                >
                  <FolderPlus className="h-4 w-4" /> Iniciar Novo Projeto
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const c = selectedClientHistory;
                    setSelectedClientHistory(null);
                    createBudgetForClient.mutate(c);
                  }}
                  className="flex-1 text-xs gap-1.5"
                >
                  <FilePlus className="h-4 w-4" /> Emitir Orçamento Rápido
                </Button>
              </div>

              {/* Projetos Vinculados */}
              <div className="space-y-2">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-primary" /> Projetos / Obras ({clientProjects.data?.length ?? 0})
                </h3>
                {(clientProjects.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum projeto vinculado a este cliente.</p>
                ) : (
                  <ul className="divide-y border rounded-md">
                    {(clientProjects.data ?? []).map((p: any) => (
                      <li key={p.id} className="p-2.5 flex items-center justify-between">
                        <div>
                          <Link to="/projects/$id" params={{ id: p.id }} className="font-medium hover:underline">
                            {p.name}
                          </Link>
                          <div className="text-xs text-muted-foreground">{dateBR(p.created_at)}</div>
                        </div>
                        <span className="text-xs px-2 py-0.5 rounded bg-secondary font-medium">{p.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Orçamentos Vinculados */}
              <div className="space-y-2">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> Orçamentos Emitidos ({clientBudgets.data?.length ?? 0})
                </h3>
                {(clientBudgets.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum orçamento emitido para este cliente.</p>
                ) : (
                  <ul className="divide-y border rounded-md">
                    {(clientBudgets.data ?? []).map((b: any) => (
                      <li key={b.id} className="p-2.5 flex items-center justify-between">
                        <div>
                          <Link to="/budgets/$id" params={{ id: b.id }} className="font-medium hover:underline">
                            {b.title} <span className="text-xs text-muted-foreground font-normal">v{b.version}</span>
                          </Link>
                          <div className="text-xs text-muted-foreground">{dateBR(b.created_at)}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">{brl(b.grand_total)}</div>
                          <div className="text-xs text-muted-foreground">{b.status}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <WorkPhotosSection
                clientId={selectedClientHistory.id}
                showAll
                allowUpload={false}
                allowPdfSelection
                title="Fotos da Obra"
                description="Todas as fotos anexadas nos levantamentos deste cliente."
              />
            </div>
          )}


          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedClientHistory(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function F({ label, v, onChange, type = "text", required, placeholder }: { label: string; v: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} required={required} placeholder={placeholder} value={v} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
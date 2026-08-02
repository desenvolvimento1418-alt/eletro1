import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Search, Download, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";
import { feedback } from "@/lib/feedback";
import { RowListSkeleton } from "@/components/ui/skeletons";
import { EmptyState } from "@/components/ui/state-view";
import { Fab } from "@/components/ui/fab";

import { seedDefaultMaterials } from "@/lib/catalog-defaults";
import { BatchPriceAdjustDialog } from "@/components/catalog/BatchPriceAdjustDialog";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({ meta: [{ title: "Materiais — Ajuda Eletricista Pro" }] }),
  component: MaterialsPage,
});

type Mat = { id: string; name: string; category?: string | null; unit: string; price: number; brand?: string | null; code?: string | null };
const EMPTY: Mat = { id: "", name: "", unit: "un", price: 0 };

function MaterialsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("todos");
  const [open, setOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [editing, setEditing] = useState<Mat>(EMPTY);

  const { data: rawData, isLoading } = useQuery({
    queryKey: ["materials"],
    queryFn: async () => {
      const { data, error } = await supabase.from("materials").select("*").order("name");
      if (error) {
        console.error("Erro ao buscar materiais:", error);
        return [];
      }
      return (data ?? []) as Mat[];
    },
  });

  const data = rawData ?? [];

  const save = useMutation({
    mutationFn: async (m: Mat) => {
      const user = (await supabase.auth.getUser()).data.user!;
      const payload = { ...m, user_id: user.id, price: Number(m.price) };
      if (m.id) { const { error } = await supabase.from("materials").update(payload).eq("id", m.id); if (error) throw error; }
      else { const { id, ...rest } = payload; void id; const { error } = await supabase.from("materials").insert(rest); if (error) throw error; }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["materials"] }); setOpen(false); feedback.saved("Material"); },
    onError: (e: any) => feedback.error(e),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("materials").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["materials"] }); feedback.deleted("Material"); },
    onError: (e: any) => feedback.error(e),
  });

  const seed = useMutation({
    mutationFn: async () => {
      const user = (await supabase.auth.getUser()).data.user!;
      return await seedDefaultMaterials(user.id);
    },
    onSuccess: (count) => { qc.invalidateQueries({ queryKey: ["materials"] }); toast.success(`${count} materiais padrões adicionados!`); },
    onError: (e: any) => feedback.error(e),
  });

  const handleBatchAdjust = async ({ category, type, amount }: { category: string; type: "percentual" | "valor"; amount: number }) => {
    const list = data;
    const targets = list.filter((m) => category === "todas" || m.category === category);

    for (const item of targets) {
      let newPrice = Number(item.price);
      if (type === "percentual") {
        newPrice = newPrice * (1 + amount / 100);
      } else {
        newPrice = newPrice + amount;
      }
      newPrice = Math.max(0, Math.round(newPrice * 100) / 100);

      await supabase.from("materials").update({ price: newPrice }).eq("id", item.id);
    }

    qc.invalidateQueries({ queryKey: ["materials"] });
  };

  const categories = Array.from(new Set(data.map((m) => m.category).filter((c): c is string => Boolean(c))));

  const filtered = data.filter((m) => {
    const matchesQuery = (m.name || "").toLowerCase().includes(q.toLowerCase()) || (m.brand && m.brand.toLowerCase().includes(q.toLowerCase()));
    const matchesCategory = selectedCat === "todos" || m.category === selectedCat;
    return matchesQuery && matchesCategory;
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Materiais</h1>
          <p className="text-sm text-muted-foreground">Catálogo de componentes e insumos elétricos.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {data.length > 0 && (
            <Button variant="outline" onClick={() => setAdjustOpen(true)}>
              <TrendingUp className="h-4 w-4" /> Reajuste em Lote
            </Button>
          )}
          {data.length === 0 && !isLoading && (
            <Button variant="outline" onClick={() => seed.mutate()} disabled={seed.isPending}>
              <Download className="h-4 w-4" />
              {seed.isPending ? "Carregando…" : "Carregar materiais padrão"}
            </Button>
          )}
          <Button onClick={() => { setEditing(EMPTY); setOpen(true); }}><Plus className="h-4 w-4" />Novo</Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome ou marca…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              onClick={() => setSelectedCat("todos")}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${selectedCat === "todos" ? "bg-primary text-primary-foreground font-medium" : "bg-secondary text-secondary-foreground hover:bg-muted"}`}
            >
              Todos ({data.length})
            </button>
            {categories.map((cat) => {
              const count = data.filter((m) => m.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCat(cat)}
                  className={`text-xs px-3 py-1 rounded-full transition-colors ${selectedCat === cat ? "bg-primary text-primary-foreground font-medium" : "bg-secondary text-secondary-foreground hover:bg-muted"}`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Card><CardContent className="p-0">
        {isLoading && <RowListSkeleton count={6} className="p-3" />}
        {!isLoading && filtered.length === 0 && (
          <EmptyState
            className="border-0 bg-transparent"
            title="Nenhum material encontrado"
            description={q ? "Ajuste a busca ou a categoria selecionada." : "Cadastre materiais ou carregue a lista inicial."}
            secondary={
              data.length === 0 ? (
                <Button variant="secondary" onClick={() => seed.mutate()} disabled={seed.isPending}>
                  <Download className="h-4 w-4" />
                  Carregar lista inicial com cabos, disjuntores e tomadas
                </Button>
              ) : undefined
            }
          />
        )}
        {!isLoading && filtered.length > 0 && (
          <ul className="stagger-list divide-y">
            {filtered.map((m) => (
              <li key={m.id} className="p-3 flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{m.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {m.category && <span className="bg-secondary px-1.5 py-0.5 rounded mr-2">{m.category}</span>}
                    {m.brand ?? ""} {m.code ? `· ${m.code}` : ""}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold">{brl(m.price)} <span className="text-xs text-muted-foreground">/ {m.unit}</span></div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="icon" variant="ghost" onClick={() => { setEditing(m); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Excluir ${m.name}?`)) del.mutate(m.id); }}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent></Card>

      <Fab label="Adicionar Material" onClick={() => { setEditing(EMPTY); setOpen(true); }} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing.id ? "Editar material" : "Novo material"}</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(editing); }} className="space-y-3">
            <div><Label>Nome*</Label><Input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Unidade</Label><Input value={editing.unit} onChange={(e) => setEditing({ ...editing, unit: e.target.value })} placeholder="un, m, kg…" /></div>
              <div><Label>Preço unitário</Label><Input type="number" step="0.01" min="0" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Marca</Label><Input value={editing.brand ?? ""} onChange={(e) => setEditing({ ...editing, brand: e.target.value })} /></div>
              <div><Label>Código</Label><Input value={editing.code ?? ""} onChange={(e) => setEditing({ ...editing, code: e.target.value })} /></div>
            </div>
            <div><Label>Categoria</Label><Input value={editing.category ?? ""} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Condutores, Proteção, Acabamento…" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={save.isPending}>Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BatchPriceAdjustDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        targetName="materiais"
        categories={categories}
        onApplyAdjustment={handleBatchAdjust}
      />
    </div>
  );
}
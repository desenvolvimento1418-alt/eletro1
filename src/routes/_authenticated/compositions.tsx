import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, Layers3, Download } from "lucide-react";
import { toast } from "sonner";
import { POINT_TYPES } from "@/lib/format";
import { seedDefaultCompositions } from "@/lib/catalog-defaults";

export const Route = createFileRoute("/_authenticated/compositions")({
  head: () => ({ meta: [{ title: "Composições — Ajuda Eletricista Pro" }] }),
  component: CompositionsPage,
});

function CompositionsPage() {
  const qc = useQueryClient();
  const [newRule, setNewRule] = useState({ name: "", point_type: "tug" });
  const [addOpen, setAddOpen] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({ item_kind: "material", ref_id: "", qty: 1 });

  const rules = useQuery({
    queryKey: ["comp-rules"],
    queryFn: async () => (await supabase.from("composition_rules").select("*").order("point_type")).data ?? [],
  });

  const items = useQuery({
    queryKey: ["comp-items"],
    queryFn: async () => (await supabase.from("composition_items").select("*, materials(name,unit), services(name,unit)")).data ?? [],
  });

  const mats = useQuery({ queryKey: ["mat-lite"], queryFn: async () => (await supabase.from("materials").select("id,name,unit").order("name")).data ?? [] });
  const svcs = useQuery({ queryKey: ["svc-lite"], queryFn: async () => (await supabase.from("services").select("id,name,unit").order("name")).data ?? [] });

  const createRule = useMutation({
    mutationFn: async () => {
      if (!newRule.name.trim()) throw new Error("Informe um nome");
      const user = (await supabase.auth.getUser()).data.user!;
      const { error } = await supabase.from("composition_rules").insert({ ...newRule, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comp-rules"] });
      setNewRule({ name: "", point_type: "tug" });
      toast.success("Regra criada");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const seedRules = useMutation({
    mutationFn: async () => {
      const user = (await supabase.auth.getUser()).data.user!;
      return await seedDefaultCompositions(user.id);
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["comp-rules"] });
      qc.invalidateQueries({ queryKey: ["comp-items"] });
      qc.invalidateQueries({ queryKey: ["materials"] });
      qc.invalidateQueries({ queryKey: ["services"] });
      toast.success(`${count} regras de composição padrão criadas!`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delRule = useMutation({
    mutationFn: async (id: string) => { await supabase.from("composition_rules").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["comp-rules"] }); qc.invalidateQueries({ queryKey: ["comp-items"] }); },
  });

  const addItem = useMutation({
    mutationFn: async () => {
      if (!addOpen || !addForm.ref_id) throw new Error("Selecione um item");
      const user = (await supabase.auth.getUser()).data.user!;
      const payload: any = {
        user_id: user.id,
        rule_id: addOpen,
        item_kind: addForm.item_kind,
        quantity_per_point: Number(addForm.qty),
      };
      if (addForm.item_kind === "material") payload.material_id = addForm.ref_id;
      else payload.service_id = addForm.ref_id;
      const { error } = await supabase.from("composition_items").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comp-items"] });
      setAddOpen(null);
      setAddForm({ item_kind: "material", ref_id: "", qty: 1 });
      toast.success("Item adicionado");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delItem = useMutation({
    mutationFn: async (id: string) => { await supabase.from("composition_items").delete().eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comp-items"] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Layers3 className="h-6 w-6 text-primary" /> Regras de composição
          </h1>
          <p className="text-sm text-muted-foreground">
            Cada regra transforma 1 tipo de ponto em uma lista de materiais + serviços. Ao gerar um orçamento, o sistema multiplica pela quantidade de pontos.
          </p>
        </div>
        {(rules.data ?? []).length === 0 && (
          <Button variant="outline" onClick={() => seedRules.mutate()} disabled={seedRules.isPending}>
            <Download className="h-4 w-4" />
            {seedRules.isPending ? "Carregando…" : "Carregar regras padrão"}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Nova regra</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); createRule.mutate(); }} className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-40">
              <Label>Nome</Label>
              <Input value={newRule.name} onChange={(e) => setNewRule({ ...newRule, name: e.target.value })} placeholder="Ex.: Instalação de tomada TUG" />
            </div>
            <div className="min-w-40">
              <Label>Tipo de ponto</Label>
              <Select value={newRule.point_type} onValueChange={(v) => setNewRule({ ...newRule, point_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-64">{POINT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button type="submit"><Plus className="h-4 w-4" />Criar regra</Button>
          </form>
        </CardContent>
      </Card>

      {(rules.data ?? []).length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground space-y-3">
            <p>Ainda sem regras de composição salvas.</p>
            <Button variant="secondary" onClick={() => seedRules.mutate()} disabled={seedRules.isPending}>
              <Download className="h-4 w-4" />
              Carregar kit inicial de composições (Tomada, Iluminação e Chuveiro)
            </Button>
          </CardContent>
        </Card>
      )}

      {(rules.data ?? []).map((r: any) => {
        const ri = (items.data ?? []).filter((i: any) => i.rule_id === r.id);
        return (
          <Card key={r.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0 py-3">
              <CardTitle className="text-base">
                {r.name}{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  · {POINT_TYPES.find((t) => t.value === r.point_type)?.label ?? r.point_type}
                </span>
              </CardTitle>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => setAddOpen(r.id)}>
                  <Plus className="h-3 w-3" /> Item
                </Button>
                <Button size="icon" variant="ghost" onClick={() => { if (confirm("Excluir regra?")) delRule.mutate(r.id); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {ri.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sem itens adicionados nesta composição.</p>
              ) : (
                <ul className="divide-y">
                  {ri.map((it: any) => (
                    <li key={it.id} className="py-2 flex items-center justify-between text-sm">
                      <div>
                        <span className="px-2 py-0.5 rounded text-xs bg-secondary mr-2">
                          {it.item_kind === "material" ? "Material" : "Serviço"}
                        </span>
                        <span className="font-medium">{it.quantity_per_point}×</span>{" "}
                        {it.item_kind === "material" ? it.materials?.name : it.services?.name}
                        <span className="text-xs text-muted-foreground"> / ponto</span>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => delItem.mutate(it.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={!!addOpen} onOpenChange={(o) => !o && setAddOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar item à composição</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); addItem.mutate(); }} className="space-y-3">
            <div>
              <Label>Tipo</Label>
              <Select value={addForm.item_kind} onValueChange={(v) => setAddForm({ ...addForm, item_kind: v, ref_id: "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="material">Material</SelectItem>
                  <SelectItem value="service">Serviço</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Item</Label>
              <Select value={addForm.ref_id} onValueChange={(v) => setAddForm({ ...addForm, ref_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione…" /></SelectTrigger>
                <SelectContent className="max-h-64">
                  {(addForm.item_kind === "material" ? mats.data : svcs.data)?.map((x: any) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.name} ({x.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Quantidade por ponto</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={addForm.qty}
                onChange={(e) => setAddForm({ ...addForm, qty: Number(e.target.value) })}
              />
            </div>
            <DialogFooter><Button type="submit">Adicionar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
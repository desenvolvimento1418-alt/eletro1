import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Wrench, Package, Loader2 } from "lucide-react";
import { brl } from "@/lib/format";
import { CatalogItemPickerDialog } from "@/components/takeoff/CatalogItemPickerDialog";
import type { ManualItem, ManualItemKind } from "@/lib/takeoff/manual-adjustments";
import { ensureClient, findDuplicateClient, type ClientLike } from "@/lib/work-hub-central";

const supabase = supabaseClient as any;

const SERVICE_TYPES = [
  { value: "instalacao", label: "Instalação elétrica" },
  { value: "manutencao", label: "Manutenção" },
  { value: "reforma", label: "Reforma / ampliação" },
  { value: "laudo", label: "Laudo / inspeção" },
  { value: "outro", label: "Outro serviço" },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clients: ClientLike[];
  onCreated?: () => void;
}

/** Criação rápida de orçamento dentro da Central da Obra (sem duplicar cliente). */
export function QuickBudgetDialog({ open, onOpenChange, clients, onCreated }: Props) {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [clientId, setClientId] = useState("");
  const [newClient, setNewClient] = useState({ name: "", phone: "", document: "", address: "" });
  const [serviceType, setServiceType] = useState("instalacao");
  const [title, setTitle] = useState("");
  const [observations, setObservations] = useState("");
  const [items, setItems] = useState<ManualItem[]>([]);
  const [picker, setPicker] = useState<ManualItemKind | null>(null);
  const [saving, setSaving] = useState(false);

  const total = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const duplicate =
    mode === "new" ? findDuplicateClient(clients, { name: newClient.name, phone: newClient.phone, document: newClient.document }) : null;

  const reset = () => {
    setMode("existing");
    setClientId("");
    setNewClient({ name: "", phone: "", document: "", address: "" });
    setServiceType("instalacao");
    setTitle("");
    setObservations("");
    setItems([]);
  };

  const submit = async () => {
    try {
      setSaving(true);
      const user = (await supabase.auth.getUser()).data.user!;

      let finalClientId = clientId;
      if (mode === "new") {
        if (newClient.name.trim().length < 3) throw new Error("Informe o nome do cliente.");
        const res = await ensureClient({
          name: newClient.name.trim(),
          phone: newClient.phone,
          document: newClient.document,
          address: newClient.address,
        });
        finalClientId = res.id;
        if (res.reused) toast.info("Cliente já cadastrado — usamos o registro existente.");
      }
      if (!finalClientId) throw new Error("Selecione um cliente.");

      const clientName = clients.find((c) => c.id === finalClientId)?.name ?? newClient.name;
      const finalTitle = title.trim() || `Orçamento — ${clientName}`;

      const materials = items.filter((i) => i.kind === "material").reduce((s, i) => s + i.quantity * i.unitPrice, 0);
      const services = items.filter((i) => i.kind === "service").reduce((s, i) => s + i.quantity * i.unitPrice, 0);

      const { data: budget, error } = await supabase
        .from("budgets")
        .insert({
          user_id: user.id,
          client_id: finalClientId,
          title: finalTitle,
          kind: serviceType,
          status: "em_elaboracao",
          observations: observations || null,
          materials_total: materials,
          services_total: services,
          grand_total: materials + services,
        })
        .select("id")
        .single();
      if (error || !budget) throw error ?? new Error("Erro ao criar orçamento.");

      if (items.length > 0) {
        await supabase.from("budget_items").insert(
          items.map((i, idx) => ({
            user_id: user.id,
            budget_id: budget.id,
            item_kind: i.kind === "material" ? "material" : "servico",
            description: i.description,
            unit: i.unit || "un",
            quantity: i.quantity,
            unit_price: i.unitPrice,
            total: i.quantity * i.unitPrice,
            origin: "manual",
            supplied_by: i.supplied_by ?? "empresa",
            sort_order: idx,
          }))
        );
      }

      qc.invalidateQueries({ queryKey: ["work-hub-central"] });
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["finance-overview"] });
      onCreated?.();
      reset();
      onOpenChange(false);
      toast.success("Orçamento criado!");
      navigate({ to: "/budgets/$id", params: { id: budget.id } });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo Orçamento</DialogTitle>
            <DialogDescription>Cliente → serviços e materiais → valores. Sem sair da Central da Obra.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={mode === "existing" ? "default" : "outline"} onClick={() => setMode("existing")}>
                Cliente existente
              </Button>
              <Button type="button" variant={mode === "new" ? "default" : "outline"} onClick={() => setMode("new")}>
                Novo cliente
              </Button>
            </div>

            {mode === "existing" ? (
              <div className="space-y-1.5">
                <Label>Cliente</Label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Input placeholder="Nome do cliente" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Telefone" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} />
                  <Input placeholder="CPF/CNPJ" value={newClient.document} onChange={(e) => setNewClient({ ...newClient, document: e.target.value })} />
                </div>
                <Input placeholder="Endereço" value={newClient.address} onChange={(e) => setNewClient({ ...newClient, address: e.target.value })} />
                {duplicate && (
                  <p className="text-xs rounded-lg bg-warning/15 text-warning px-3 py-2">
                    Já existe o cliente “{duplicate.name}”. Ele será reaproveitado, sem duplicar o cadastro.
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              <div className="space-y-1.5">
                <Label>Tipo de serviço</Label>
                <Select value={serviceType} onValueChange={setServiceType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SERVICE_TYPES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Título do orçamento</Label>
                <Input placeholder="Ex.: Instalação elétrica — Apto 302" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Serviços e materiais</Label>
                <div className="flex gap-1.5">
                  <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setPicker("service")}>
                    <Wrench className="h-3.5 w-3.5" /> Serviço
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setPicker("material")}>
                    <Package className="h-3.5 w-3.5" /> Material
                  </Button>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum item ainda. Você também pode adicionar depois no orçamento.</p>
              ) : (
                <div className="space-y-1.5">
                  {items.map((i, idx) => (
                    <div key={i.id} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
                      <span className="flex-1 min-w-0 truncate">
                        {i.kind === "material" ? "📦" : "🔧"} {i.description}
                        <span className="text-muted-foreground"> · {i.quantity} {i.unit}</span>
                      </span>
                      <span className="font-semibold tabular-nums">{brl(i.quantity * i.unitPrice)}</span>
                      <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, k) => k !== idx))}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex justify-between border-t pt-2 text-sm font-bold">
                    <span>Total</span>
                    <span className="tabular-nums">{brl(total)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Observações</Label>
              <Textarea rows={2} value={observations} onChange={(e) => setObservations(e.target.value)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={submit} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Salvar orçamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {picker && (
        <CatalogItemPickerDialog
          open={!!picker}
          onOpenChange={(v) => !v && setPicker(null)}
          kind={picker}
          onConfirm={(item) => {
            setItems((prev) => [...prev, item]);
            setPicker(null);
          }}
        />
      )}
    </>
  );
}

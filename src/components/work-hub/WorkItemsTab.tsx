import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { brl, num } from "@/lib/format";
import type { HubItem } from "@/hooks/useWorkHub";

type Props = {
  kind: "material" | "servico";
  items: HubItem[];
  disabled?: boolean;
  completedIds?: string[];
  onToggleDone?: (id: string) => void;
  onSave: (item: Partial<HubItem> & { item_kind: string }) => void;
  onDelete: (item: HubItem) => void;
};

const empty = { description: "", unit: "un", quantity: 1, unit_price: 0 };

/** Lista editável de materiais ou serviços da obra, sincronizada com o orçamento. */
export function WorkItemsTab({ kind, items, disabled, completedIds = [], onToggleDone, onSave, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<HubItem | null>(null);
  const [form, setForm] = useState(empty);

  const isMaterial = kind === "material";
  const total = items.reduce((s, i) => s + (Number(i.total) || 0), 0);

  const startNew = () => {
    setEditing(null);
    setForm({ ...empty, unit: isMaterial ? "un" : "sv" });
    setOpen(true);
  };

  const startEdit = (item: HubItem) => {
    setEditing(item);
    setForm({
      description: item.description,
      unit: item.unit,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
    });
    setOpen(true);
  };

  const submit = () => {
    if (!form.description.trim()) return;
    onSave({ ...form, id: editing?.id, item_kind: isMaterial ? "material" : "servico" } as any);
    setOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">{isMaterial ? "📦 Materiais da obra" : "🔧 Serviços da obra"}</CardTitle>
          <CardDescription>
            {items.length} {items.length === 1 ? "item" : "itens"} • Total {brl(total)} — alterações atualizam o orçamento.
          </CardDescription>
        </div>
        <Button size="sm" onClick={startNew} disabled={disabled}>
          <Plus className="h-4 w-4" /> Adicionar
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {disabled && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Vincule um orçamento a esta obra para gerenciar {isMaterial ? "materiais" : "serviços"}.
          </p>
        )}
        {!disabled && items.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhum item cadastrado.</p>
        )}
        {items.map((item) => {
          const done = completedIds.includes(item.id);
          return (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
              {!isMaterial && onToggleDone && (
                <Checkbox checked={done} onCheckedChange={() => onToggleDone(item.id)} aria-label="Concluído" />
              )}
              <div className="min-w-[160px] flex-1">
                <p className={`font-medium ${done ? "line-through text-muted-foreground" : ""}`}>{item.description}</p>
                <p className="text-xs text-muted-foreground">
                  {num(item.quantity)} {item.unit} × {brl(item.unit_price)}
                  {item.origin === "manual" && " • manual"}
                </p>
              </div>
              <Badge variant="secondary">{brl(item.total)}</Badge>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => startEdit(item)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => onDelete(item)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar" : "Adicionar"} {isMaterial ? "material" : "serviço"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Unidade</Label>
                <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Quantidade</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Valor unit.</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.unit_price}
                  onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Total: {brl(form.quantity * form.unit_price)}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

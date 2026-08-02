import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Check, Trash2, Pencil } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { openReceivables, sumReceivables } from "@/lib/finance";
import type { ReceivableInput } from "@/hooks/useWorkFinanceExtras";

type Props = {
  receivables: any[];
  onSave: (v: ReceivableInput) => void;
  onDelete: (id: string) => void;
  onConfirm: (row: any) => void;
};

const today = () => new Date().toISOString().slice(0, 10);

/** Previsão de recebimentos futuros combinados com o cliente. */
export function ReceivablesCard({ receivables, onSave, onDelete, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<ReceivableInput>({ amount: 0, due_date: today(), notes: "" });

  const start = (r?: any) => {
    setEditing(r ?? null);
    setForm({ id: r?.id, amount: Number(r?.amount ?? 0), due_date: r?.due_date ?? today(), notes: r?.notes ?? "" });
    setOpen(true);
  };

  const submit = () => {
    if (!form.amount) return;
    onSave(form);
    setOpen(false);
  };

  const pendingTotal = sumReceivables(receivables);
  const openList = openReceivables(receivables);

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base">📅 Recebimentos previstos</CardTitle>
            <CardDescription>
              {openList.length} previsão(ões) em aberto · {brl(pendingTotal)}
            </CardDescription>
          </div>
          <Button size="sm" className="shrink-0" onClick={() => start()}>
            <Plus className="h-4 w-4" /> Previsão
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {receivables.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Nenhum recebimento futuro informado.
          </p>
        )}
        {receivables.map((r) => {
          const isOpen = (r.status ?? "previsto") === "previsto";
          const late = isOpen && String(r.due_date) < today();
          return (
            <div
              key={r.id}
              className={`flex flex-wrap items-center gap-3 rounded-md border p-3 ${late ? "border-destructive/50 bg-destructive/5" : ""}`}
            >
              <div className="min-w-[160px] flex-1">
                <p className="font-semibold">{brl(r.amount)}</p>
                <p className="text-xs text-muted-foreground">
                  Previsto para {dateBR(r.due_date)}
                  {late ? " • ⚠ vencido" : ""}
                  {!isOpen ? " • ✅ recebido" : ""}
                  {r.notes ? ` • ${r.notes}` : ""}
                </p>
              </div>
              <div className="flex gap-1">
                {isOpen && (
                  <Button size="icon" variant="ghost" aria-label="Confirmar recebimento" onClick={() => onConfirm(r)}>
                    <Check className="h-4 w-4 text-success" />
                  </Button>
                )}
                <Button size="icon" variant="ghost" aria-label="Editar previsão" onClick={() => start(r)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Excluir previsão" onClick={() => onDelete(r.id)}>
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
            <DialogTitle>{editing ? "Editar previsão" : "Novo recebimento previsto"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor esperado</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Data prevista</Label>
                <Input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Observação</Label>
              <Textarea
                rows={2}
                placeholder="Ex.: cliente informou que pagará após a entrega"
                value={form.notes ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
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

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { EXPENSE_CATEGORIES, expenseCategoryEmoji, expenseCategoryLabel, sumExpenses } from "@/lib/finance";
import type { ExpenseInput } from "@/hooks/useWorkFinanceExtras";

type Props = {
  expenses: any[];
  onSave: (v: ExpenseInput) => void;
  onDelete: (id: string) => void;
};

const today = () => new Date().toISOString().slice(0, 10);

/** Despesas lançadas diretamente na obra (combustível, frete, ferramentas...). */
export function WorkExpensesCard({ expenses, onSave, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<ExpenseInput>({
    description: "",
    category: "outros",
    amount: 0,
    spent_at: today(),
    notes: "",
  });

  const start = (e?: any) => {
    setEditing(e ?? null);
    setForm({
      id: e?.id,
      description: e?.description ?? "",
      category: e?.category ?? "outros",
      amount: Number(e?.amount ?? 0),
      spent_at: e?.spent_at ?? today(),
      notes: e?.notes ?? "",
    });
    setOpen(true);
  };

  const submit = () => {
    if (!form.description.trim()) return;
    onSave(form);
    setOpen(false);
  };

  const total = sumExpenses(expenses);

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base">🧾 Despesas da obra</CardTitle>
            <CardDescription>
              {expenses.length} lançamento(s) · total {brl(total)}
            </CardDescription>
          </div>
          <Button size="sm" className="shrink-0" onClick={() => start()}>
            <Plus className="h-4 w-4" /> Despesa
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {expenses.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Nenhuma despesa lançada nesta obra.
          </p>
        )}
        {expenses.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
            <div className="min-w-[160px] flex-1">
              <p className="font-semibold">
                {expenseCategoryEmoji(e.category)} {e.description}
              </p>
              <p className="text-xs text-muted-foreground">
                {dateBR(e.spent_at)} • {expenseCategoryLabel(e.category)}
                {e.notes ? ` • ${e.notes}` : ""}
              </p>
            </div>
            <span className="font-bold text-destructive">- {brl(e.amount)}</span>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" aria-label="Editar despesa" onClick={() => start(e)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Excluir despesa" onClick={() => onDelete(e.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar despesa" : "Nova despesa"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input
                value={form.description}
                placeholder="Ex.: Combustível ida e volta"
                onChange={(ev) => setForm((f) => ({ ...f, description: ev.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(ev) => setForm((f) => ({ ...f, amount: Number(ev.target.value) }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Data</Label>
                <Input
                  type="date"
                  value={form.spent_at}
                  onChange={(ev) => setForm((f) => ({ ...f, spent_at: ev.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.emoji} {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Observação</Label>
              <Textarea
                rows={2}
                value={form.notes ?? ""}
                onChange={(ev) => setForm((f) => ({ ...f, notes: ev.target.value }))}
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

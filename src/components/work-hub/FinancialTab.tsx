import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { PAYMENT_METHODS, paymentMethodLabel, type FinanceSummary } from "@/lib/work-hub";

type Props = {
  finance: FinanceSummary;
  payments: any[];
  paymentMethod?: string | null;
  onSave: (v: { id?: string; amount: number; method: string; paid_at: string; notes?: string | null }) => void;
  onDelete: (id: string) => void;
  onChangeMethod?: (method: string) => void;
};

const today = () => new Date().toISOString().slice(0, 10);

/** Controle financeiro da obra: contratado, recebido, pendente e histórico. */
export function FinancialTab({ finance, payments, paymentMethod, onSave, onDelete, onChangeMethod }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<string>(paymentMethod || PAYMENT_METHODS[0].value);
  const [paidAt, setPaidAt] = useState(today());
  const [notes, setNotes] = useState("");

  const start = (p?: any) => {
    setEditing(p ?? null);
    setAmount(Number(p?.amount ?? finance.pending) || 0);
    setMethod(p?.method ?? paymentMethod ?? PAYMENT_METHODS[0].value);
    setPaidAt(p?.paid_at ?? today());
    setNotes(p?.notes ?? "");
    setOpen(true);
  };

  const submit = () => {
    if (!amount) return;
    onSave({ id: editing?.id, amount, method, paid_at: paidAt, notes: notes.trim() || null });
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">💰 Resumo financeiro</CardTitle>
          <CardDescription>Valores contratados e recebidos desta obra.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Valor contratado" value={brl(finance.contracted)} />
            <Metric label="Valor recebido" value={brl(finance.received)} className="text-success" />
            <Metric label="Saldo pendente" value={brl(finance.pending)} className="text-destructive" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Recebido</span>
              <span>{finance.percent}%</span>
            </div>
            <Progress value={finance.percent} className="h-2" />
          </div>
          {onChangeMethod && (
            <div className="max-w-xs space-y-1.5">
              <Label>Forma de pagamento combinada</Label>
              <Select value={paymentMethod ?? ""} onValueChange={onChangeMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-base">Histórico de pagamentos</CardTitle>
            <CardDescription>{payments.length} lançamento(s).</CardDescription>
          </div>
          <Button size="sm" onClick={() => start()}>
            <Plus className="h-4 w-4" /> Registrar pagamento
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {payments.length === 0 && (
            <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhum pagamento registrado.</p>
          )}
          {payments.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
              <div className="min-w-[160px] flex-1">
                <p className="font-semibold">{brl(p.amount)}</p>
                <p className="text-xs text-muted-foreground">
                  {dateBR(p.paid_at)} • {paymentMethodLabel(p.method)}
                  {p.notes ? ` • ${p.notes}` : ""}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => start(p)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => onDelete(p.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar pagamento" : "Registrar pagamento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor</Label>
                <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <Label>Data</Label>
                <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Forma de pagamento</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Observação</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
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
    </div>
  );
}

function Metric({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold ${className}`}>{value}</p>
    </div>
  );
}

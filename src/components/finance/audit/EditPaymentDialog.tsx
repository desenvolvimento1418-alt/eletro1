import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PAYMENT_METHODS, stripClosureTag } from "@/lib/work-hub";
import type { AuditPayment } from "@/hooks/useFinanceAudit";

type Props = {
  payment: AuditPayment | null;
  onClose: () => void;
  onSave: (values: { id: string; amount: number; method: string; paid_at: string; paid_time: string | null; notes: string | null; previous: AuditPayment }) => void;
};

/** Edição de um recebimento existente: sempre atualiza, nunca cria novo. */
export function EditPaymentDialog({ payment, onClose, onSave }: Props) {
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0].value);
  const [paidAt, setPaidAt] = useState("");
  const [paidTime, setPaidTime] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!payment) return;
    setAmount(Number(payment.amount) || 0);
    setMethod(payment.method ?? PAYMENT_METHODS[0].value);
    setPaidAt(String(payment.paid_at ?? "").slice(0, 10));
    setPaidTime(String(payment.paid_time ?? "").slice(0, 5));
    setNotes(stripClosureTag(payment.notes));
  }, [payment]);

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar recebimento</DialogTitle>
          <DialogDescription>A alteração atualiza o lançamento existente e fica registrada no histórico.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Valor (R$)</Label>
            <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Data</Label>
              <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Hora</Label>
              <Input type="time" value={paidTime} onChange={(e) => setPaidTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Forma de pagamento</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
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
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            disabled={!payment || !amount}
            onClick={() => {
              if (!payment) return;
              onSave({
                id: payment.id,
                amount,
                method,
                paid_at: paidAt,
                paid_time: paidTime || null,
                notes: notes.trim() || null,
                previous: payment,
              });
              onClose();
            }}
          >
            Salvar alteração
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

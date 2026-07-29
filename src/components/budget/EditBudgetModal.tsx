import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_LABELS } from "@/lib/format";

interface EditBudgetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: { title: string; client_id: string; status: string; validity_days: number };
  onFormChange: (form: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  clients: any[];
}

export function EditBudgetModal({
  open,
  onOpenChange,
  form,
  onFormChange,
  onSubmit,
  isSaving,
  clients,
}: EditBudgetModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar informações do orçamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Título do Orçamento*</Label>
            <Input
              required
              value={form.title}
              onChange={(e) => onFormChange({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <Label>Cliente</Label>
            <Select
              value={form.client_id}
              onValueChange={(v) => onFormChange({ ...form, client_id: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => onFormChange({ ...form, status: v })}
              >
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

            <div>
              <Label>Validade (Dias)</Label>
              <Input
                type="number"
                value={form.validity_days}
                onChange={(e) => onFormChange({ ...form, validity_days: Number(e.target.value) })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando…" : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
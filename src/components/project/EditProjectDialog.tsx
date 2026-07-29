import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PROPERTY_TYPES } from "@/lib/format";

interface EditProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editForm: any;
  onFormChange: (form: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  clients: any[];
}

export function EditProjectDialog({
  open,
  onOpenChange,
  editForm,
  onFormChange,
  onSubmit,
  isSaving,
  clients,
}: EditProjectDialogProps) {
  if (!editForm) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar informações do projeto</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Nome do projeto*</Label>
            <Input
              required
              value={editForm.name}
              onChange={(e) => onFormChange({ ...editForm, name: e.target.value })}
            />
          </div>
          <div>
            <Label>Cliente</Label>
            <Select
              value={editForm.client_id}
              onValueChange={(v) => onFormChange({ ...editForm, client_id: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {clients?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tipo de imóvel</Label>
              <Select
                value={editForm.property_type}
                onValueChange={(v) => onFormChange({ ...editForm, property_type: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROPERTY_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Fornecimento</Label>
              <Select
                value={editForm.supply_type}
                onValueChange={(v) => onFormChange({ ...editForm, supply_type: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monofasico">Monofásico</SelectItem>
                  <SelectItem value="bifasico">Bifásico</SelectItem>
                  <SelectItem value="trifasico">Trifásico</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tensão (V)</Label>
              <Select
                value={editForm.voltage}
                onValueChange={(v) => onFormChange({ ...editForm, voltage: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="127">127 V</SelectItem>
                  <SelectItem value="220">220 V</SelectItem>
                  <SelectItem value="127/220">127/220 V</SelectItem>
                  <SelectItem value="380">380 V</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Endereço da obra</Label>
              <Input
                value={editForm.address}
                onChange={(e) => onFormChange({ ...editForm, address: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>Descrição</Label>
            <Textarea
              rows={2}
              value={editForm.description}
              onChange={(e) => onFormChange({ ...editForm, description: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Salvando…" : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
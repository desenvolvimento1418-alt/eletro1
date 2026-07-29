import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import { brl } from "@/lib/format";

interface AddItemDialogProps {
  kind: "material" | "service" | "custom" | null;
  addForm: { ref_id: string; description: string; quantity: number; unit: string; unit_price: number };
  mats: any[];
  svcs: any[];
  onFormChange: (form: any) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function AddItemDialog({
  kind,
  addForm,
  mats,
  svcs,
  onFormChange,
  onSubmit,
  onClose,
}: AddItemDialogProps) {
  const open = !!kind;
  const catalog = kind === "material" ? mats : kind === "service" ? svcs : [];
  const [searchFilter, setSearchFilter] = useState("");

  const filteredCatalog = catalog.filter((x: any) =>
    (x.name || "").toLowerCase().includes(searchFilter.toLowerCase()) ||
    (x.category || "").toLowerCase().includes(searchFilter.toLowerCase())
  );

  const handleSelectCatalog = (refId: string) => {
    const item = catalog.find((x) => x.id === refId);
    if (item) {
      onFormChange({
        ...addForm,
        ref_id: refId,
        description: item.name,
        unit: item.unit,
        unit_price: Number(item.price),
      });
    } else {
      onFormChange({ ...addForm, ref_id: refId });
    }
  };

  const handleClose = () => {
    setSearchFilter("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Adicionar {kind === "material" ? "material" : kind === "service" ? "serviço" : "item"}
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
            setSearchFilter("");
          }}
          className="space-y-3"
        >
          {kind !== "custom" && (
            <div className="space-y-1.5">
              <Label className="text-xs">Selecionar do catálogo ({catalog.length} cadastrados)</Label>
              
              {catalog.length > 5 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Filtrar catálogo por nome ou categoria..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="pl-8 h-8 text-xs"
                  />
                </div>
              )}

              <Select value={addForm.ref_id} onValueChange={handleSelectCatalog}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Ou preencha manualmente abaixo" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {filteredCatalog.length === 0 ? (
                    <div className="p-3 text-xs text-muted-foreground text-center">
                      Nenhum item encontrado no catálogo.
                    </div>
                  ) : (
                    filteredCatalog.map((x: any) => (
                      <SelectItem key={x.id} value={x.id} className="text-xs">
                        {x.name} · {brl(x.price)}/{x.unit}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs">Descrição / Nome do Item*</Label>
            <Input
              required
              value={addForm.description}
              onChange={(e) => onFormChange({ ...addForm, description: e.target.value })}
              placeholder="Ex: Cabo flexível 2.5mm²"
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Qtd</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={addForm.quantity}
                onChange={(e) => onFormChange({ ...addForm, quantity: Number(e.target.value) })}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Unidade</Label>
              <Input
                value={addForm.unit}
                onChange={(e) => onFormChange({ ...addForm, unit: e.target.value })}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Preço Un. (R$)</Label>
              <Input
                type="number"
                step="0.01"
                value={addForm.unit_price}
                onChange={(e) => onFormChange({ ...addForm, unit_price: Number(e.target.value) })}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20 flex justify-between items-center text-xs font-semibold">
            <span className="text-muted-foreground">Subtotal do item:</span>
            <span className="text-primary font-bold">{brl((addForm.quantity || 0) * (addForm.unit_price || 0))}</span>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit">Adicionar ao Orçamento</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
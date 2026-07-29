import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, Percent, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";

interface BatchPriceAdjustDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetName: "materiais" | "serviços";
  categories: string[];
  onApplyAdjustment: (params: { category: string; type: "percentual" | "valor"; amount: number }) => Promise<void>;
}

export function BatchPriceAdjustDialog({
  open,
  onOpenChange,
  targetName,
  categories,
  onApplyAdjustment,
}: BatchPriceAdjustDialogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("todas");
  const [adjustType, setAdjustType] = useState<"percentual" | "valor">("percentual");
  const [amount, setAmount] = useState<number>(5);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount === 0) return toast.error("Informe um valor de reajuste diferente de zero.");

    setLoading(true);
    try {
      await onApplyAdjustment({
        category: selectedCategory,
        type: adjustType,
        amount,
      });
      toast.success(`Preços dos ${targetName} reajustados com sucesso!`);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao reajustar preços.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Reajuste de Preços em Lote ({targetName})
          </DialogTitle>
          <DialogDescription>
            Atualize o valor de todos os {targetName} ou de uma categoria específica (ex.: aumento do cobre ou inflação).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <Label>Aplicar na Categoria</Label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias ({targetName})</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tipo de Reajuste</Label>
              <Select value={adjustType} onValueChange={(v: any) => setAdjustType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentual">Percentual (%)</SelectItem>
                  <SelectItem value="valor">Valor Fixo (R$)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Valor / Percentual</Label>
              <div className="relative">
                <Input
                  type="number"
                  step="0.1"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder={adjustType === "percentual" ? "Ex.: 10" : "Ex.: 2.50"}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                  {adjustType === "percentual" ? <Percent className="h-3.5 w-3.5" /> : <DollarSign className="h-3.5 w-3.5" />}
                </span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-muted/50 rounded-md border text-xs text-muted-foreground space-y-1">
            <span className="font-semibold text-foreground block">Exemplo:</span>
            {adjustType === "percentual" ? (
              <p>Um item de R$ 100,00 passará a custar <b>{brl(100 * (1 + amount / 100))}</b>.</p>
            ) : (
              <p>Um item de R$ 100,00 passará a custar <b>{brl(100 + amount)}</b>.</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Aplicando..." : "Confirmar Reajuste"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
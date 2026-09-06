import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShoppingBag, ClipboardCheck, MessageCircle } from "lucide-react";

interface ShoppingListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shoppingListText: string;
  materialCount: number;
  clientName?: string | null;
  onCopy: () => void;
  onSendWhatsapp: () => void;
}

export function ShoppingListDialog({
  open,
  onOpenChange,
  shoppingListText,
  materialCount,
  clientName,
  onCopy,
  onSendWhatsapp,
}: ShoppingListDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" /> Lista de Materiais da Obra
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-md border bg-primary/5 p-3">
            <p className="text-sm font-semibold">
              {materialCount} {materialCount === 1 ? "material" : "materiais"} calculados
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Esta lista é independente da cobrança do orçamento. Ela permanece disponível mesmo quando os materiais são fornecidos pelo cliente.
            </p>
          </div>

          {clientName && (
            <p className="text-xs text-muted-foreground">
              Destinatário: <span className="font-semibold text-foreground">{clientName}</span>
            </p>
          )}

          <div className="bg-muted/50 p-3 rounded-md font-mono text-xs whitespace-pre-wrap max-h-72 overflow-y-auto border">
            {shoppingListText}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onCopy} className="w-full sm:w-auto">
            <ClipboardCheck className="h-4 w-4" /> Copiar Lista
          </Button>
          <Button onClick={onSendWhatsapp} className="w-full sm:w-auto">
            <MessageCircle className="h-4 w-4" /> Enviar ao Cliente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

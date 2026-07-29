import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShoppingBag, ClipboardCheck, MessageCircle } from "lucide-react";

interface ShoppingListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shoppingListText: string;
  onCopy: () => void;
  onSendWhatsapp: () => void;
}

export function ShoppingListDialog({
  open,
  onOpenChange,
  shoppingListText,
  onCopy,
  onSendWhatsapp,
}: ShoppingListDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" /> Lista de Compras / Depósito
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Envie esta lista simplificada sem preços para o fornecedor ou loja de materiais elétricos fazer a cotação.
          </p>

          <div className="bg-muted/50 p-3 rounded-md font-mono text-xs whitespace-pre-wrap max-h-60 overflow-y-auto border">
            {shoppingListText}
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onCopy} className="w-full sm:w-auto">
            <ClipboardCheck className="h-4 w-4" /> Copiar Texto
          </Button>
          <Button onClick={onSendWhatsapp} className="w-full sm:w-auto">
            <MessageCircle className="h-4 w-4" /> Enviar WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
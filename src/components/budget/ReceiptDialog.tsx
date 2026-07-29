import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Receipt, Printer } from "lucide-react";
import { brl, dateBR } from "@/lib/format";

interface ReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: any;
  clientName?: string | null;
  budgetTitle: string;
  grandTotal: number;
}

export function ReceiptDialog({
  open,
  onOpenChange,
  profile,
  clientName,
  budgetTitle,
  grandTotal,
}: ReceiptDialogProps) {
  const handlePrint = () => {
    const content = document.getElementById("receipt-print-area")?.innerHTML;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        `<html><head><title>Recibo</title><style>body { font-family: system-ui, sans-serif; padding: 2rem; }</style></head><body>${content}</body></html>`
      );
      win.document.close();
      win.print();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" /> Recibo / Ordem de Serviço
          </DialogTitle>
        </DialogHeader>

        <div
          id="receipt-print-area"
          className="space-y-4 p-4 border rounded-lg bg-card text-card-foreground text-sm"
        >
          <div className="flex justify-between items-start border-b pb-3">
            <div>
              <h3 className="font-bold text-base">
                {profile?.company_name || profile?.full_name || "Prestador de Serviços"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {profile?.phone} · {profile?.email}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold px-2 py-1 rounded bg-primary/10 text-primary uppercase">
                Recibo
              </span>
              <p className="text-xs text-muted-foreground mt-1">{dateBR(new Date())}</p>
            </div>
          </div>

          <div className="space-y-1">
            <p>
              <b>Recebi de:</b> {clientName || "Cliente"}
            </p>
            <p>
              <b>A quantia de:</b>{" "}
              <span className="font-bold text-primary">{brl(grandTotal)}</span>
            </p>
            <p>
              <b>Referente a:</b> Serviço de instalações elétricas referente à proposta{" "}
              <i>"{budgetTitle}"</i>.
            </p>
          </div>

          <div className="pt-6 mt-6 border-t text-center space-y-1">
            <div className="border-b border-foreground/30 pb-1 max-w-xs mx-auto font-medium">
              {profile?.full_name || profile?.company_name || "Eletricista Responsável"}
            </div>
            <p className="text-xs text-muted-foreground">Assinatura do Recebedor</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Imprimir Recibo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
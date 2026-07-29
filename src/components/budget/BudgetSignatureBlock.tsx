import { FileCheck } from "lucide-react";

interface BudgetSignatureBlockProps {
  companyName?: string | null;
  clientName?: string | null;
}

export function BudgetSignatureBlock({ companyName, clientName }: BudgetSignatureBlockProps) {
  return (
    <div className="mt-8 pt-6 border-t space-y-8 text-sm">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
        <FileCheck className="h-4 w-4" /> Aceite da Proposta Comercial
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Declaro estar ciente e de acordo com os valores, especificações de materiais e serviços discriminados nesta proposta.
      </p>

      <div className="grid grid-cols-2 gap-8 pt-6">
        <div className="text-center space-y-1">
          <div className="border-b border-foreground/30 pb-1 font-medium">
            {companyName || "Eletricista Responsável"}
          </div>
          <div className="text-xs text-muted-foreground">Responsável Técnico</div>
        </div>

        <div className="text-center space-y-1">
          <div className="border-b border-foreground/30 pb-1 font-medium">
            {clientName || "Cliente"}
          </div>
          <div className="text-xs text-muted-foreground">Assinatura de Aceite do Cliente</div>
        </div>
      </div>
    </div>
  );
}
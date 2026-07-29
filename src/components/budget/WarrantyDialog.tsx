import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Printer } from "lucide-react";
import { dateBR } from "@/lib/format";

interface WarrantyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: any;
  clientName?: string | null;
  budgetTitle: string;
  createdDate: string;
}

export function WarrantyDialog({
  open,
  onOpenChange,
  profile,
  clientName,
  budgetTitle,
}: WarrantyDialogProps) {
  const handlePrint = () => {
    const content = document.getElementById("warranty-print-area")?.innerHTML;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        `<html><head><title>Termo de Garantia</title><style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 2.5rem; color: #111; line-height: 1.6; }
          h1, h2, h3 { color: #0f172a; }
          .border-top { border-top: 1px solid #cbd5e1; padding-top: 1rem; margin-top: 2rem; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
        </style></head><body>${content}</body></html>`
      );
      win.document.close();
      win.print();
    }
  };

  const today = dateBR(new Date());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-5 w-5 text-primary" /> Termo de Garantia & Conclusão de Serviço
          </DialogTitle>
        </DialogHeader>

        <div
          id="warranty-print-area"
          className="space-y-4 p-5 border rounded-lg bg-card text-card-foreground text-sm"
        >
          <div className="flex justify-between items-start border-b pb-3">
            <div>
              <h2 className="font-bold text-lg text-primary">
                {profile?.company_name || profile?.full_name || "Prestador de Serviços Elétricos"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {profile?.document ? `CPF/CNPJ: ${profile.document} · ` : ""}
                {profile?.phone ? `Tel: ${profile.phone}` : ""}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold px-2 py-1 rounded bg-primary/10 text-primary uppercase border border-primary/20">
                Certificado de Garantia
              </span>
              <p className="text-xs text-muted-foreground mt-1.5">Emissão: {today}</p>
            </div>
          </div>

          <div className="space-y-3">
            <p>
              <b>Cliente Beneficiário:</b> {clientName || "Cliente"}
            </p>
            <p>
              <b>Serviço Executado:</b> Instalações elétricas referentes à proposta comercial{" "}
              <i>"{budgetTitle}"</i>.
            </p>

            <div className="p-3 bg-muted/40 rounded border space-y-2 text-xs">
              <h4 className="font-bold text-foreground uppercase tracking-wide text-[11px]">
                1. Condições e Prazo da Garantia
              </h4>
              <p>
                Oferecemos garantia legal de <b>90 (noventa) dias</b> sobre os serviços de mão de obra de
                instalação efetuados, contados a partir da data de entrega da obra, cobrindo eventuais defeitos
                provenientes do serviço prestado.
              </p>
              <p>
                Os materiais fornecidos de fábrica possuem garantia assegurada diretamente pelos respectivos fabricantes,
                conforme os termos e manuais dos produtos.
              </p>

              <h4 className="font-bold text-foreground uppercase tracking-wide text-[11px] pt-1">
                2. Exclusões da Garantia
              </h4>
              <ul className="list-disc pl-4 space-y-1">
                <li>Intervenções ou alterações executadas por terceiros não autorizados.</li>
                <li>Sobrecargas elétricas causadas por ligação de equipamentos acima da capacidade dimensionada.</li>
                <li>Surtos atmosféricos (raios) ou manobras indevidas da rede da concessionária elétrica local.</li>
                <li>Uso inadequado, umidade excessiva não prevista ou danos mecânicos intencionais/acidentais.</li>
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-8 border-top text-center text-xs">
            <div className="space-y-1">
              <div className="border-b border-foreground/40 pb-1 font-medium">
                {profile?.full_name || profile?.company_name || "Eletricista Responsável"}
              </div>
              <p className="text-muted-foreground">Responsável Técnico</p>
            </div>

            <div className="space-y-1">
              <div className="border-b border-foreground/40 pb-1 font-medium">
                {clientName || "Cliente"}
              </div>
              <p className="text-muted-foreground">Recebimento e Aceite da Obra</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Imprimir Termo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
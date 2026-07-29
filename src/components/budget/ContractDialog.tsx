import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileSignature, Printer } from "lucide-react";
import { brl, dateBR } from "@/lib/format";

interface ContractDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: any;
  client: any;
  budgetTitle: string;
  grandTotal: number;
  paymentTerms?: string | null;
  observations?: string | null;
}

export function ContractDialog({
  open,
  onOpenChange,
  profile,
  client,
  budgetTitle,
  grandTotal,
  paymentTerms,
  observations,
}: ContractDialogProps) {
  const handlePrint = () => {
    const content = document.getElementById("contract-print-area")?.innerHTML;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        `<html><head><title>Contrato de Prestação de Serviços Elétricos</title><style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 2.5rem; color: #0f172a; line-height: 1.6; font-size: 13px; }
          h1, h2, h3 { color: #1e3a8a; margin-top: 1.5rem; margin-bottom: 0.5rem; }
          .title { text-align: center; border-bottom: 2px solid #1e3a8a; pb: 1rem; margin-bottom: 1.5rem; }
          .clause { margin-bottom: 1rem; }
          .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; margin-top: 3rem; text-align: center; }
          .sig-line { border-top: 1px solid #0f172a; padding-top: 0.5rem; font-weight: bold; }
        </style></head><body>${content}</body></html>`
      );
      win.document.close();
      win.print();
    }
  };

  const today = dateBR(new Date());
  const contractorName = profile?.company_name || profile?.full_name || "CONTRATADO";
  const clientName = client?.name || "CONTRATANTE";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <FileSignature className="h-5 w-5 text-primary" /> Contrato de Prestação de Serviços Elétricos
          </DialogTitle>
        </DialogHeader>

        <div
          id="contract-print-area"
          className="space-y-4 p-5 border rounded-lg bg-card text-card-foreground text-xs leading-relaxed"
        >
          <div className="text-center border-b pb-3 space-y-1">
            <h1 className="font-extrabold text-base text-primary uppercase tracking-wide">
              CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE INSTALAÇÕES ELÉTRICAS
            </h1>
            <p className="text-muted-foreground text-[11px]">
              Documento vinculado à proposta commercial: <b>{budgetTitle}</b>
            </p>
          </div>

          <div className="space-y-2">
            <p>
              Pelo presente instrumento particular, de um lado:
            </p>
            <p className="p-2.5 rounded bg-muted/40 border">
              <b>CONTRATADO:</b> {contractorName}
              {profile?.document ? `, inscrito no CPF/CNPJ sob o nº ${profile.document}` : ""}
              {profile?.crea_cft ? `, Registro Profissional ${profile.crea_cft}` : ""}
              {profile?.phone ? `, Tel: ${profile.phone}` : ""}
              {profile?.email ? `, E-mail: ${profile.email}` : ""}.
            </p>
            <p className="p-2.5 rounded bg-muted/40 border">
              <b>CONTRATANTE:</b> {clientName}
              {client?.document ? `, CPF/CNPJ nº ${client.document}` : ""}
              {client?.phone ? `, Tel: ${client.phone}` : ""}
              {client?.address ? `, Endereço: ${client.address}` : ""}.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="clause">
              <h3 className="font-bold text-sm text-foreground uppercase border-b pb-0.5 mb-1">
                CLÁUSULA PRIMEIRA — DO OBJETO E ESCOPO
              </h3>
              <p>
                O presente contrato tem por objeto a execução de serviços especializados de instalações elétricas referente à proposta <i>"{budgetTitle}"</i>.
              </p>
              {observations && (
                <div className="mt-1.5 p-2 bg-muted/20 border rounded italic">
                  <b>Especificações do Escopo:</b> {observations}
                </div>
              )}
            </div>

            <div className="clause">
              <h3 className="font-bold text-sm text-foreground uppercase border-b pb-0.5 mb-1">
                CLÁUSULA SEGUNDA — VALOR E CONDIÇÕES DE PAGAMENTO
              </h3>
              <p>
                Pela execução dos serviços objeto deste contrato, o CONTRATANTE pagará ao CONTRATADO o valor total ajustado de{" "}
                <b className="text-primary font-bold">{brl(grandTotal)}</b>.
              </p>

              <p className="mt-1">
                <b>Forma e parcelamento:</b> {paymentTerms || "Padrão conforme alinhado verbalmente entre as partes (ex: 50% na aprovação e 50% na entrega)."}.
              </p>
            </div>

            <div className="clause">
              <h3 className="font-bold text-sm text-foreground uppercase border-b pb-0.5 mb-1">
                CLÁUSULA TERCEIRA — MATERIAIS E INFRAESTRUTURA
              </h3>
              <p>
                Os materiais fornecidos e suas respectivas especificações técnicas constam na proposta comercial. Caso haja fornecimento por parte do CONTRATANTE, este compromete-se a disponibilizar os insumos no local da obra dentro do prazo hábil para não interromper a execução do cronograma.
              </p>
            </div>

            <div className="clause">
              <h3 className="font-bold text-sm text-foreground uppercase border-b pb-0.5 mb-1">
                CLÁUSULA QUARTA — GARANTIA E CONFORMIDADE (NBR 5410)
              </h3>
              <p>
                O CONTRATADO garante a qualidade técnica dos serviços executados pelo prazo legal de 90 (noventa) dias a contar da data de entrega da obra, desde que respeitadas as condições normais de uso e preservação da instalação.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t space-y-8">
            <p className="text-center font-medium">
              E, por estarem assim justos e contratados, assinam o presente instrumento em duas vias de igual teor.
            </p>

            <p className="text-right text-muted-foreground">Data: {today}</p>

            <div className="grid grid-cols-2 gap-8 pt-4 text-center">
              <div className="space-y-1">
                <div className="border-b border-foreground/40 pb-1 font-bold">
                  {contractorName}
                </div>
                <p className="text-muted-foreground text-[11px]">CONTRATADO / RESPONSÁVEL TÉCNICO</p>
              </div>

              <div className="space-y-1">
                <div className="border-b border-foreground/40 pb-1 font-bold">
                  {clientName}
                </div>
                <p className="text-muted-foreground text-[11px]">CONTRATANTE / CLIENTE</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-1" /> Imprimir / PDF do Contrato
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
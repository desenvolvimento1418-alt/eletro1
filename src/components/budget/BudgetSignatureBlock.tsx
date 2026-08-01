import { FileCheck, ShieldCheck } from "lucide-react";
import { dateTimeBR } from "@/lib/format";

interface BudgetSignatureBlockProps {
  companyName?: string | null;
  clientName?: string | null;
  signatureData?: string | null;
  signatureName?: string | null;
  signedAt?: string | null;
  signatureIp?: string | null;
  status?: string | null;
}

export function BudgetSignatureBlock({
  companyName,
  clientName,
  signatureData,
  signatureName,
  signedAt,
  signatureIp,
  status,
}: BudgetSignatureBlockProps) {
  const signed = !!signedAt;

  return (
    <div className="mt-8 pt-6 border-t space-y-8 text-sm">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
        <FileCheck className="h-4 w-4" /> Aceite da Proposta Comercial
      </div>

      {signed && (
        <div className="rounded-md border-2 border-success/60 bg-success/5 p-3 flex items-start gap-2">
          <ShieldCheck className="h-5 w-5 text-success shrink-0" />
          <div className="text-xs">
            <div className="font-bold text-success uppercase tracking-wide">
              Documento assinado digitalmente{status === "concluido" ? " · concluído" : ""}
            </div>
            <div>
              Assinado por <strong>{signatureName || clientName}</strong> em {dateTimeBR(signedAt!)}
              {signatureIp ? ` · IP ${signatureIp}` : ""}
            </div>
          </div>
        </div>
      )}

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
          {signatureData ? (
            <img
              src={signatureData}
              alt={`Assinatura de ${signatureName || clientName || "cliente"}`}
              className="mx-auto h-16 object-contain"
            />
          ) : null}
          <div className="border-b border-foreground/30 pb-1 font-medium">
            {signatureName || clientName || "Cliente"}
          </div>
          <div className="text-xs text-muted-foreground">
            {signed ? "Assinatura digital do cliente" : "Assinatura de Aceite do Cliente"}
          </div>
        </div>
      </div>
    </div>
  );
}

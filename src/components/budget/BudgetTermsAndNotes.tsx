import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface BudgetTermsAndNotesProps {
  paymentTerms: string;
  observations: string;
  locked: boolean;
  onUpdatePaymentTerms: (val: string) => void;
  onUpdateObservations: (val: string) => void;
  electricianMaterials?: any[];
  clientMaterials?: any[];
}

export function BudgetTermsAndNotes({
  paymentTerms,
  observations,
  locked,
  onUpdatePaymentTerms,
  onUpdateObservations,
  electricianMaterials = [],
  clientMaterials = [],
}: BudgetTermsAndNotesProps) {
  return (
    <>
      <Card className="no-print">
        <CardHeader className="py-3">
          <CardTitle className="text-base">Condições e observações do orçamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div>
            <Label className="text-xs">Condições de pagamento</Label>
            <Textarea
              disabled={locked}
              rows={2}
              value={paymentTerms}
              onChange={(e) => onUpdatePaymentTerms(e.target.value)}
              placeholder="Ex.: 50% na aprovação, 50% na entrega da obra"
              className="text-xs"
            />
          </div>
          <div>
            <Label className="text-xs">Escopo do Serviço & Observações Técnicas</Label>
            <Textarea
              disabled={locked}
              rows={4}
              value={observations}
              onChange={(e) => onUpdateObservations(e.target.value)}
              placeholder="Escopo detalhado do projeto..."
              className="text-xs"
            />
          </div>
        </CardContent>
      </Card>

      {/* Exibição formatada para PDF / Impressão */}
      <div className="hidden print:block text-sm space-y-4 border p-4 rounded-md bg-muted/20">
        <div>
          <h3 className="font-bold text-base border-b pb-1 mb-2">ESCOPO E CONDIÇÕES DO ORÇAMENTO</h3>
          {observations && (
            <p className="text-xs text-foreground leading-relaxed whitespace-pre-line mb-3">
              {observations}
            </p>
          )}

          {clientMaterials.length > 0 && (
            <div className="mt-3 p-3 border rounded bg-sky-50 text-xs space-y-1">
              <span className="font-bold text-sky-900 block uppercase">
                MATERIAIS NÃO INCLUSOS (RESPONSABILIDADE DO CLIENTE)
              </span>
              <p className="text-sky-800">
                Os seguintes materiais deverão ser fornecidos pelo contratante conforme quantitativos técnicos abaixo e não estão inclusos no total deste orçamento:
              </p>
              <ul className="list-disc pl-4 pt-1 space-y-0.5">
                {clientMaterials.map((m, idx) => (
                  <li key={idx}>
                    {m.quantity} {m.unit} — {m.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {electricianMaterials.length > 0 && (
            <div className="mt-3 p-3 border rounded bg-emerald-50 text-xs space-y-1">
              <span className="font-bold text-emerald-900 block uppercase">
                MATERIAIS INCLUSOS NO ORÇAMENTO (FORNECIMENTO DO PROFISSIONAL)
              </span>
              <ul className="list-disc pl-4 pt-1 space-y-0.5">
                {electricianMaterials.map((m, idx) => (
                  <li key={idx}>
                    {m.quantity} {m.unit} — {m.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {paymentTerms && (
            <div className="mt-3 pt-2 border-t text-xs">
              <b>Condições de pagamento:</b> {paymentTerms}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
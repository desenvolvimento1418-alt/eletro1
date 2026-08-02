import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import { FileDown, FileText, Shield, Images, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { generatePdfDocument, pdfFileNames } from "@/lib/pdf/pdf-service";
import { buildFinalReportHTML, buildPhotoReportHTML, buildWarrantyHTML, type HubDocContext } from "@/lib/work-hub-pdf";

type Props = {
  ctx: HubDocContext;
  onSaveWarranty?: (v: { warranty_months: number; warranty_terms: string }) => void;
  /** "docs" mostra só os documentos, "warranty" só a garantia, "all" mostra tudo. */
  section?: "all" | "docs" | "warranty";
};

/** Documentos da obra: orçamento, OS, relatórios e garantia. */
export function DocumentsTab({ ctx, onSaveWarranty, section = "all" }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [months, setMonths] = useState<number>(Number(ctx.order?.warranty_months ?? 12));
  const [terms, setTerms] = useState<string>(ctx.order?.warranty_terms ?? "");

  const exportDoc = async (key: string, html: string, name: string, title: string) => {
    setBusy(key);
    try {
      await generatePdfDocument({ html, fileName: name, title });
    } catch (e) {
      toast.error((e as Error).message || "Falha ao gerar o PDF");
    } finally {
      setBusy(null);
    }
  };

  const clientName = ctx.client?.name || ctx.project?.name || "obra";

  return (
    <div className="space-y-4">
      {section !== "warranty" && (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">📄 Documentos da obra</CardTitle>
          <CardDescription>Gere e consulte todos os documentos vinculados a esta obra.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">

          <Button variant="outline" className="justify-start" asChild disabled={!ctx.budget}>
            {ctx.budget ? (
              <Link to="/budgets/$id" params={{ id: ctx.budget.id }}>
                <FileText className="h-4 w-4" /> Abrir orçamento <ExternalLink className="ml-auto h-3.5 w-3.5" />
              </Link>
            ) : (
              <span>
                <FileText className="h-4 w-4" /> Sem orçamento vinculado
              </span>
            )}
          </Button>

          <Button variant="outline" className="justify-start" asChild disabled={!ctx.order}>
            {ctx.order ? (
              <Link to="/service-orders/$id" params={{ id: ctx.order.id }}>
                <FileText className="h-4 w-4" /> Abrir Ordem de Serviço <ExternalLink className="ml-auto h-3.5 w-3.5" />
              </Link>
            ) : (
              <span>
                <FileText className="h-4 w-4" /> Sem OS gerada
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            className="justify-start"
            disabled={busy !== null}
            onClick={() => exportDoc("final", buildFinalReportHTML(ctx), pdfFileNames.report("Obra_Final", clientName), "Relatório Final")}
          >
            <FileDown className="h-4 w-4" /> Relatório final
          </Button>

          <Button
            variant="outline"
            className="justify-start"
            disabled={busy !== null}
            onClick={() => exportDoc("photos", buildPhotoReportHTML(ctx), pdfFileNames.report("Fotografico", clientName), "Relatório Fotográfico")}
          >
            <Images className="h-4 w-4" /> Relatório fotográfico ({ctx.photos.length})
          </Button>

          <Button
            variant="outline"
            className="justify-start"
            disabled={busy !== null}
            onClick={() => exportDoc("warranty", buildWarrantyHTML(ctx), pdfFileNames.warranty(clientName), "Garantia")}
          >
            <Shield className="h-4 w-4" /> Termo de garantia
          </Button>
        </CardContent>
      </Card>
      )}

      {section !== "docs" && onSaveWarranty && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">🛡 Garantia</CardTitle>
            <CardDescription>Prazo e condições aplicados ao termo de garantia.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-w-[200px] space-y-1.5">
              <Label>Prazo (meses)</Label>
              <Input type="number" min={0} value={months} onChange={(e) => setMonths(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Condições</Label>
              <Textarea
                rows={5}
                placeholder="Deixe em branco para usar as condições padrão."
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onSaveWarranty({ warranty_months: months, warranty_terms: terms })}>
                Salvar garantia
              </Button>
              <Button
                variant="outline"
                disabled={busy !== null}
                onClick={() => exportDoc("warranty", buildWarrantyHTML(ctx), pdfFileNames.warranty(clientName), "Garantia")}
              >
                <Shield className="h-4 w-4" /> Termo de garantia (PDF)
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}

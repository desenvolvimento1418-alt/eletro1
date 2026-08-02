import { useState } from "react";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { generatePdfDocument } from "@/lib/pdf/pdf-service";
import {
  FINANCE_REPORTS,
  buildFinanceBusinessReportHTML,
  type FinanceReportContext,
  type FinanceReportKind,
} from "@/lib/finance-business-pdf";

/** Geração dos relatórios financeiros em PDF. */
export function FinanceReportsCard({ context }: { context: FinanceReportContext }) {
  const [busy, setBusy] = useState<FinanceReportKind | null>(null);

  const download = async (kind: FinanceReportKind) => {
    setBusy(kind);
    try {
      await generatePdfDocument({
        html: buildFinanceBusinessReportHTML(kind, context),
        fileName: `financeiro-${kind}-${new Date().toISOString().slice(0, 10)}.pdf`,
        title: FINANCE_REPORTS.find((r) => r.value === kind)?.label,
      });
    } catch {
      /* toast tratado no serviço de PDF */
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Relatórios em PDF</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 p-4 pt-0">
        {FINANCE_REPORTS.map((r) => (
          <div key={r.value} className="flex items-center justify-between gap-3 rounded-md border p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{r.label}</p>
              <p className="truncate text-xs text-muted-foreground">{r.description}</p>
            </div>
            <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => download(r.value)}>
              <FileDown className="h-4 w-4" />
              {busy === r.value ? "Gerando..." : "Baixar"}
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import {
  parseSpreadsheetFile,
  autoDetectColumns,
  processRowsWithMapping,
  PriceTableKind,
  RoundingRule,
  ColumnMapping,
  ParsedRow,
} from "@/lib/price-table-import";

import { ImporterStepUpload } from "./importer/ImporterStepUpload";
import { ImporterStepMapping } from "./importer/ImporterStepMapping";
import { ImporterStepPreview } from "./importer/ImporterStepPreview";
import { ImporterConfirmModal } from "./importer/ImporterConfirmModal";

interface PriceTableImporterProps {
  existingMaterials: any[];
  existingServices: any[];
  onImportConfirm: (params: {
    fileName: string;
    rows: ParsedRow[];
    tableKind: PriceTableKind;
    roundingRule: RoundingRule;
  }) => Promise<void>;
  onCancel: () => void;
}

export function PriceTableImporter({
  existingMaterials,
  existingServices,
  onImportConfirm,
  onCancel,
}: PriceTableImporterProps) {
  const [step, setStep] = useState<"upload" | "mapping" | "preview">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, any>[]>([]);

  const [tableKind, setTableKind] = useState<PriceTableKind>("both");
  const [roundingRule, setRoundingRule] = useState<RoundingRule>("5");
  const [mapping, setMapping] = useState<ColumnMapping>({
    nameCol: "",
    priceCol: "",
    avgPriceCol: "",
    minPriceCol: "",
    maxPriceCol: "",
    categoryCol: "",
    unitCol: "",
  });

  const [processedRows, setProcessedRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // 1. File Upload Handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = e.target.files?.[0];
    if (!uploaded) return;

    try {
      setFile(uploaded);
      const parsed = await parseSpreadsheetFile(uploaded);
      if (parsed.rows.length === 0) {
        toast.error("O arquivo selecionado está vazio.");
        return;
      }

      setHeaders(parsed.headers);
      setRawRows(parsed.rows);

      // Auto detect columns
      const autoCols = autoDetectColumns(parsed.headers);
      setMapping(autoCols);
      setStep("mapping");
      toast.success(`Planilha "${uploaded.name}" lida com sucesso (${parsed.rows.length} linhas)!`);
    } catch (err: any) {
      toast.error(`Erro ao ler arquivo: ${err.message || "Formato inválido"}`);
    }
  };

  // 2. Process Mapping Step
  const handleProcessMapping = () => {
    if (!mapping.nameCol) return toast.error("Selecione qual coluna contém o Nome do Item/Serviço.");
    if (!mapping.priceCol && !mapping.avgPriceCol) {
      return toast.error("Selecione ao menos uma coluna com o Preço ou Preço Médio.");
    }

    const processed = processRowsWithMapping(
      rawRows,
      mapping,
      tableKind,
      roundingRule,
      existingMaterials,
      existingServices
    );

    if (processed.length === 0) return toast.error("Nenhuma linha válida encontrada com o mapeamento atual.");

    setProcessedRows(processed);
    setStep("preview");
  };

  // Bulk action handlers for preview step
  const setAllActions = (action: "create" | "update" | "ignore") => {
    setProcessedRows((prev) =>
      prev.map((r) => {
        if (action === "update" && !r.matchedExistingId) return r;
        return { ...r, action };
      })
    );
  };

  const toggleRowAction = (idx: number, action: "create" | "update" | "ignore") => {
    setProcessedRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, action } : r))
    );
  };

  const createCount = processedRows.filter((r) => r.action === "create").length;
  const updateCount = processedRows.filter((r) => r.action === "update").length;
  const ignoreCount = processedRows.filter((r) => r.action === "ignore").length;

  const handleFinalSubmit = async () => {
    if (!file) return;
    setImporting(true);
    try {
      await onImportConfirm({
        fileName: file.name,
        rows: processedRows.filter((r) => r.action !== "ignore"),
        tableKind,
        roundingRule,
      });
      toast.success("Tabela de preços importada com sucesso!");
    } catch (err: any) {
      toast.error(err.message || "Erro ao importar tabela de preços.");
    } finally {
      setImporting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Indicador de Passos */}
      <div className="flex items-center justify-between bg-muted/40 p-3 rounded-lg border text-xs">
        <div className={`flex items-center gap-1.5 ${step === "upload" ? "font-bold text-primary" : "text-muted-foreground"}`}>
          <span className="h-5 w-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-mono">1</span>
          Arquivo Excel/CSV
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        <div className={`flex items-center gap-1.5 ${step === "mapping" ? "font-bold text-primary" : "text-muted-foreground"}`}>
          <span className="h-5 w-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-mono">2</span>
          Mapeamento de Colunas
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        <div className={`flex items-center gap-1.5 ${step === "preview" ? "font-bold text-primary" : "text-muted-foreground"}`}>
          <span className="h-5 w-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-mono">3</span>
          Pré-visualização & Importação
        </div>
      </div>

      {step === "upload" && (
        <ImporterStepUpload onFileChange={handleFileChange} onCancel={onCancel} />
      )}

      {step === "mapping" && (
        <ImporterStepMapping
          fileName={file?.name}
          headersCount={headers.length}
          headers={headers}
          tableKind={tableKind}
          onTableKindChange={setTableKind}
          roundingRule={roundingRule}
          onRoundingRuleChange={setRoundingRule}
          mapping={mapping}
          onMappingChange={setMapping}
          onBack={() => setStep("upload")}
          onProcess={handleProcessMapping}
        />
      )}

      {step === "preview" && (
        <ImporterStepPreview
          fileName={file?.name}
          processedRows={processedRows}
          createCount={createCount}
          updateCount={updateCount}
          ignoreCount={ignoreCount}
          onSetAllActions={setAllActions}
          onToggleRowAction={toggleRowAction}
          onReconfigure={() => setStep("mapping")}
          onBack={() => setStep("mapping")}
          onOpenConfirm={() => setConfirmOpen(true)}
        />
      )}

      {confirmOpen && (
        <ImporterConfirmModal
          createCount={createCount}
          updateCount={updateCount}
          importing={importing}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleFinalSubmit}
        />
      )}
    </div>
  );
}
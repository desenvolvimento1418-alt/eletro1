import { FileCheck, Printer, FileJson } from "lucide-react";

export type ExportFormat = "pdf" | "pdf_sample" | "json";

interface ExportFormatSelectorProps {
  value: ExportFormat;
  onChange: (format: ExportFormat) => void;
}

export function ExportFormatSelector({ value, onChange }: ExportFormatSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div
        onClick={() => onChange("pdf_sample")}
        className={`p-2.5 rounded-xl border-2 cursor-pointer transition flex flex-col items-center text-center space-y-1 ${
          value === "pdf_sample"
            ? "border-primary bg-primary/5 font-bold"
            : "border-border hover:bg-muted/50"
        }`}
      >
        <FileCheck className="h-5 w-5 text-emerald-600" />
        <div>
          <div className="text-xs text-foreground">Memorial PDF</div>
          <div className="text-[9px] text-muted-foreground font-normal">Baixar PDF de Exemplo</div>
        </div>
      </div>

      <div
        onClick={() => onChange("pdf")}
        className={`p-2.5 rounded-xl border-2 cursor-pointer transition flex flex-col items-center text-center space-y-1 ${
          value === "pdf"
            ? "border-primary bg-primary/5 font-bold"
            : "border-border hover:bg-muted/50"
        }`}
      >
        <Printer className="h-5 w-5 text-primary" />
        <div>
          <div className="text-xs text-foreground">PDF Dinâmico</div>
          <div className="text-[9px] text-muted-foreground font-normal">Imprimir/PDF Atual</div>
        </div>
      </div>

      <div
        onClick={() => onChange("json")}
        className={`p-2.5 rounded-xl border-2 cursor-pointer transition flex flex-col items-center text-center space-y-1 ${
          value === "json"
            ? "border-primary bg-primary/5 font-bold"
            : "border-border hover:bg-muted/50"
        }`}
      >
        <FileJson className="h-5 w-5 text-amber-600" />
        <div>
          <div className="text-xs text-foreground">Dados JSON</div>
          <div className="text-[9px] text-muted-foreground font-normal">Backup / Importar</div>
        </div>
      </div>
    </div>
  );
}
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer, FileText } from "lucide-react";
import { toast } from "sonner";
import {
  gerarDocumento,
  DocumentType,
} from "@/lib/project-pdf-template";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { downloadNativePDF } from "@/lib/pdf-native-exporter";

interface ExportProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: any;
  profile?: any;
  rooms: any[];
  points: any[];
  circuits: any[];
  budgets: any[];
}

export function ExportProjectDialog({
  open,
  onOpenChange,
  project,
  profile,
  rooms,
  points,
  circuits,
  budgets,
}: ExportProjectDialogProps) {
  const [docType, setDocType] = useState<DocumentType>("projeto_completo");
  const [exportFormat, setExportFormat] = useState<"pdf_native" | "pdf_print" | "json">("pdf_native");
  const [downloading, setDownloading] = useState(false);

  const cleanProjectName = (project?.name || "projeto").toLowerCase().replace(/[^a-z0-9]/g, "_");

  const handleDownloadJSON = () => {
    const dataStr = JSON.stringify(
      { project, profile, rooms, points, circuits, budgets, exportedAt: new Date().toISOString(), version: "1.0" },
      null,
      2
    );
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `projeto_${cleanProjectName}_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("Arquivo JSON do projeto baixado!");
    onOpenChange(false);
  };

  const handleDownloadNativePDF = async () => {
    setDownloading(true);
    try {
      const htmlContent = gerarDocumento({
        data: { project, profile, rooms, points, circuits, budgets },
        tipoDocumento: docType,
      });

      const fileName = `${docType}_${cleanProjectName}_${new Date().toISOString().split("T")[0]}.pdf`;
      await downloadNativePDF({
        htmlContent,
        fileName,
        title: docType.replace("_", " ").toUpperCase(),
      });
      onOpenChange(false);
    } catch (e: any) {
      toast.error(`Erro ao baixar PDF: ${e.message}`);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPDF = (selectedType: DocumentType) => {
    try {
      const htmlContent = gerarDocumento({
        data: { project, profile, rooms, points, circuits, budgets },
        tipoDocumento: selectedType,
      });

      const win = window.open("", "_blank");
      if (win) {
        win.document.write(htmlContent);
        win.document.close();
        setTimeout(() => {
          win.print();
        }, 400);
        toast.success("Documento aberto para impressão/PDF!");
      } else {
        toast.error("Permita pop-ups no navegador para visualizar e salvar o PDF.");
      }
    } catch (e: any) {
      toast.error(`Erro ao gerar PDF: ${e.message}`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-primary" /> Baixar Documento do Projeto
          </DialogTitle>
          <DialogDescription className="text-xs">
            Selecione o tipo de arquivo e formato de saída desejado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div>
            <Label className="text-xs font-bold">Formato de Exportação</Label>
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              <button
                type="button"
                onClick={() => setExportFormat("pdf_native")}
                className={`p-2 rounded-xl border text-[11px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                  exportFormat === "pdf_native"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted hover:bg-muted/80"
                }`}
              >
                <Download className="h-4 w-4" /> PDF Nativo
              </button>
              <button
                type="button"
                onClick={() => setExportFormat("pdf_print")}
                className={`p-2 rounded-xl border text-[11px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                  exportFormat === "pdf_print"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted hover:bg-muted/80"
                }`}
              >
                <Printer className="h-4 w-4" /> Impressão
              </button>
              <button
                type="button"
                onClick={() => setExportFormat("json")}
                className={`p-2 rounded-xl border text-[11px] font-bold transition flex flex-col items-center justify-center gap-1 ${
                  exportFormat === "json"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted hover:bg-muted/80"
                }`}
              >
                <FileText className="h-4 w-4" /> Dados JSON
              </button>
            </div>
          </div>

          {exportFormat !== "json" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Documento Específico</Label>
              <Select value={docType} onValueChange={(v) => setDocType(v as DocumentType)}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="projeto_completo">📘 Projeto Completo Técnico (Sem preços)</SelectItem>
                  <SelectItem value="lista_materiais">🧰 Lista Técnica de Materiais (Sem preços)</SelectItem>
                  <SelectItem value="diagrama_unifilar">⚡ Diagrama Unifilar</SelectItem>
                  <SelectItem value="diagrama_disjuntores">🔌 Diagrama de Disjuntores</SelectItem>
                  <SelectItem value="orcamento">📄 Proposta Comercial & Orçamento (Com valores)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {exportFormat === "json" ? (
            <Button onClick={handleDownloadJSON} className="font-bold gap-1.5">
              <Download className="h-4 w-4" /> Baixar JSON
            </Button>
          ) : exportFormat === "pdf_native" ? (
            <Button onClick={handleDownloadNativePDF} disabled={downloading} className="font-bold gap-1.5">
              <Download className="h-4 w-4" /> {downloading ? "Gerando PDF..." : "Baixar Arquivo PDF"}
            </Button>
          ) : (
            <Button onClick={() => handlePrintPDF(docType)} className="font-bold gap-1.5">
              <Printer className="h-4 w-4" /> Abrir no Navegador
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
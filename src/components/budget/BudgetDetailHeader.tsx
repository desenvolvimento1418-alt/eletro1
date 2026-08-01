import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  ShoppingBag,
  Receipt,
  ShieldCheck,
  FileSignature,
  Copy,
  Printer,
  Calculator,
  Link2,
  Ban,
  Download,
  GitBranch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { statusMeta, isSigned } from "@/lib/budget-lifecycle";
import { downloadNativePDF } from "@/lib/pdf-native-exporter";

interface BudgetDetailHeaderProps {
  budget: any;
  locked: boolean;
  showCalculationMemory: boolean;
  onToggleCalculationMemory: () => void;
  onOpenEdit: () => void;
  onDelete: () => void;
  onOpenShoppingList: () => void;
  onOpenReceipt: () => void;
  onOpenWarranty: () => void;
  onOpenContract: () => void;
  onDuplicate: () => void;
  isDuplicating: boolean;
  onOpenShare: () => void;
  onCancel: () => void;
  onCreateNewVersion: () => void;
  isCreatingNewVersion: boolean;
}

export function BudgetDetailHeader({
  budget,
  locked,
  showCalculationMemory,
  onToggleCalculationMemory,
  onOpenEdit,
  onDelete,
  onOpenShoppingList,
  onOpenReceipt,
  onOpenWarranty,
  onOpenContract,
  onDuplicate,
  isDuplicating,
  onOpenShare,
  onCancel,
  onCreateNewVersion,
  isCreatingNewVersion,
}: BudgetDetailHeaderProps) {
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const signed = isSigned(budget.status);

  const handleDownloadPDF = async () => {
    const element = document.querySelector(".print-area");
    if (!element) return;

    setDownloadingPDF(true);
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"/>
          <title>${budget.title}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 15px; color: #111; font-size: 12px; }
            .card { border: 1px solid #ddd; padding: 12px; margin-bottom: 12px; border-radius: 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
            th { background: #f4f4f5; font-size: 10px; text-transform: uppercase; }
            .no-print { display: none !important; }
          </style>
        </head>
        <body>
          ${element.innerHTML}
        </body>
        </html>
      `;

      const cleanTitle = (budget.title || "orcamento").toLowerCase().replace(/[^a-z0-9]/g, "_");
      await downloadNativePDF({
        htmlContent,
        fileName: `orcamento_${cleanTitle}_v${budget.version}.pdf`,
        title: budget.title,
      });
    } finally {
      setDownloadingPDF(false);
    }
  };

  return (
    <div className="space-y-3 no-print">
      <div>
        <Link
          to="/budgets"
          className="text-sm text-muted-foreground inline-flex items-center gap-1 hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar para orçamentos
        </Link>
      </div>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {budget.title}
          </h1>
          <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
            <span className="font-mono font-semibold">V{budget.version}</span>
            <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${statusMeta(budget.status).className}`}>
              {statusMeta(budget.status).icon} {statusMeta(budget.status).label}
            </span>
            {signed ? (
              <span className="text-success font-medium">🔒 assinado — edição bloqueada</span>
            ) : (
              locked && <span className="text-warning font-medium">🔒 congelado</span>
            )}
          </div>
          {signed && (
            <p className="text-xs text-muted-foreground mt-1">
              Documento fechado. Para alterar valores, crie uma nova versão — a versão assinada é preservada.
            </p>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleCalculationMemory}
            title="Ver detalhamento da memória de cálculo"
          >
            <Calculator className="h-4 w-4 mr-1 text-primary" /> Memória de Cálculo
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenEdit}
            disabled={signed}
            title={signed ? "Orçamento assinado: crie uma nova versão para editar" : "Editar orçamento"}
          >
            <Pencil className="h-4 w-4" /> Editar
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:bg-destructive/10"
            onClick={onDelete}
            disabled={signed}
            title={signed ? "Orçamento assinado não pode ser excluído" : "Excluir orçamento"}
          >
            <Trash2 className="h-4 w-4" /> Excluir
          </Button>

          <Button variant="secondary" size="sm" onClick={onOpenShoppingList}>
            <ShoppingBag className="h-4 w-4" /> Lista de Compras
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenReceipt}>
            <Receipt className="h-4 w-4" /> Recibo / OS
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenWarranty}>
            <ShieldCheck className="h-4 w-4 text-primary" /> Termo de Garantia
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenContract}>
            <FileSignature className="h-4 w-4 text-primary" /> Contrato
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onDuplicate}
            disabled={isDuplicating}
          >
            <Copy className="h-4 w-4" /> {isDuplicating ? "Duplicando…" : "Duplicar"}
          </Button>

          <Button
            onClick={handleDownloadPDF}
            disabled={downloadingPDF}
            size="sm"
            className="font-bold gap-1 bg-primary text-primary-foreground shadow-xs"
          >
            <Download className="h-4 w-4" /> {downloadingPDF ? "Gerando..." : "Baixar PDF"}
          </Button>

          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Imprimir
          </Button>

          <Button size="sm" variant="secondary" onClick={onOpenShare}>
            <Link2 className="h-4 w-4" /> Link para o cliente
          </Button>

          {locked && (
            <Button
              variant={signed ? "default" : "outline"}
              size="sm"
              onClick={onCreateNewVersion}
              disabled={isCreatingNewVersion}
              title="Cria uma nova versão em rascunho preservando a versão atual no histórico"
            >
              <GitBranch className="h-4 w-4" />{" "}
              {isCreatingNewVersion ? "Criando..." : "Nova versão"}
            </Button>
          )}

          {!["cancelado", "aprovado", "assinado", "concluido"].includes(budget.status) && (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={onCancel}
            >
              <Ban className="h-4 w-4" /> Cancelar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
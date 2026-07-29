import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  Download,
  Printer,
  FileCheck,
  ExternalLink,
  History,
  DollarSign,
  Layers,
} from "lucide-react";
import {
  gerarDocumento,
  DocumentType,
  ProjectPDFData,
} from "@/lib/project-pdf-template";
import { ProjectBudgetsTab } from "@/components/project/ProjectBudgetsTab";
import { ProjectHistoryTab } from "@/components/project/ProjectHistoryTab";
import { toast } from "sonner";

interface ProjectReviewAndDocsTabProps {
  project: any;
  profile?: any;
  rooms: any[];
  points: any[];
  circuits: any[];
  budgets: any[];
  historyLogs?: any[];
  onNavigateToTab: (tabId: string) => void;
}

export function ProjectReviewAndDocsTab({
  project,
  profile,
  rooms,
  points,
  circuits,
  budgets,
  historyLogs = [],
  onNavigateToTab,
}: ProjectReviewAndDocsTabProps) {
  const [generatingDoc, setGeneratingDoc] = useState(false);

  const hasRooms = rooms.length > 0;
  const hasPoints = points.length > 0;
  const hasCircuits = circuits.length > 0;
  const hasBudget = budgets.length > 0;

  const pdfData: ProjectPDFData = {
    project,
    profile,
    rooms,
    points,
    circuits,
    budgets,
  };

  const handlePrintSpecificDoc = (tipoDocumento: DocumentType) => {
    setGeneratingDoc(true);
    try {
      const htmlContent = gerarDocumento({
        data: pdfData,
        tipoDocumento,
      });

      const win = window.open("", "_blank");
      if (win) {
        win.document.write(htmlContent);
        win.document.close();
        setTimeout(() => {
          win.print();
        }, 400);
        toast.success(`Documento gerado com sucesso!`);
      } else {
        toast.error("Permita pop-ups no navegador para visualizar e salvar o PDF.");
      }
    } catch (e: any) {
      toast.error(`Erro ao gerar documento: ${e.message}`);
    } finally {
      setGeneratingDoc(false);
    }
  };

  const handleGenerateAllDocuments = async () => {
    setGeneratingDoc(true);
    const documentTypes: { tipo: DocumentType; name: string }[] = [
      { tipo: "projeto_completo", name: "Projeto Completo Técnico" },
      { tipo: "lista_materiais", name: "Lista de Materiais" },
      { tipo: "diagrama_unifilar", name: "Diagrama Unifilar" },
      { tipo: "diagrama_disjuntores", name: "Diagrama de Disjuntores" },
      { tipo: "orcamento", name: "Orçamento Comercial" },
    ];

    try {
      for (const item of documentTypes) {
        const htmlContent = gerarDocumento({
          data: pdfData,
          tipoDocumento: item.tipo,
        });

        const win = window.open("", "_blank");
        if (win) {
          win.document.write(htmlContent);
          win.document.close();
          setTimeout(() => {
            win.print();
          }, 300);
        }
      }
      toast.success("Todos os 5 documentos foram gerados em janelas separadas!");
    } catch (e: any) {
      toast.error(`Erro ao gerar documentos: ${e.message}`);
    } finally {
      setGeneratingDoc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2 text-primary">
          <FileCheck className="h-5 w-5 text-primary" /> 8. Revisão do Projeto & Geração de Documentos
        </h2>
        <p className="text-xs text-muted-foreground">
          Confira o checklist de etapas e escolha exatamente qual documento deseja emitir. Documentos técnicos do projeto são isentos de informações financeiras.
        </p>
      </div>

      {/* Checklist de Validação do Projeto */}
      <Card>
        <CardHeader className="pb-3 bg-muted/20 border-b">
          <CardTitle className="text-base font-bold">Checklist de Validação do Projeto</CardTitle>
          <CardDescription className="text-xs">
            Verificação do preenchimento das etapas necessárias antes da emissão
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 space-y-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <CheckItem label="1. Dados do Projeto & Cliente" isOk={!!project.name} onClick={() => onNavigateToTab("dados")} />
            <CheckItem label="2. Cômodos e Pontos Elétricos" isOk={hasRooms && hasPoints} onClick={() => onNavigateToTab("ambientes")} />
            <CheckItem label="3. Equipamentos & TUEs" isOk={hasPoints} onClick={() => onNavigateToTab("equipamentos")} />
            <CheckItem label="4. Circuitos & Dimensionamento NBR 5410" isOk={hasCircuits} onClick={() => onNavigateToTab("circuitos")} />
            <CheckItem label="5. Quadro & Diagramas Unifilares" isOk={hasCircuits} onClick={() => onNavigateToTab("diagrama")} />
            <CheckItem label="6. Lista de Materiais Consolidados" isOk={hasPoints} onClick={() => onNavigateToTab("materiais")} />
            <CheckItem label="7. Atribuição de Fornecimento & Orçamento" isOk={hasBudget} onClick={() => onNavigateToTab("orcamento")} />
          </div>
        </CardContent>
      </Card>

      {/* Central de Emissão de Documentos Especificos */}
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/20 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Printer className="h-5 w-5 text-primary" /> Central de Emissão de Documentos PDF
          </CardTitle>
          <Button
            onClick={handleGenerateAllDocuments}
            disabled={generatingDoc}
            variant="secondary"
            size="sm"
            className="font-bold text-xs gap-1.5"
          >
            <Layers className="h-4 w-4 text-primary" /> 📦 Gerar Todos os Documentos
          </Button>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* 1. Projeto Completo */}
            <div className="p-3.5 rounded-xl border bg-primary/5 border-primary/20 space-y-2 flex flex-col justify-between">
              <div>
                <div className="font-bold text-sm text-primary flex items-center gap-1.5">
                  📘 Projeto Completo Técnico (NBR 5410)
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Relatório mestre técnico com Capa, Configurações, Memorial Descritivo, Tabela de Circuitos, Lista Técnica de Materiais, Disjuntores e Unifilar (estritamente sem preços).
                </p>
              </div>

              <Button
                onClick={() => handlePrintSpecificDoc("projeto_completo")}
                disabled={generatingDoc}
                className="w-full text-xs font-bold gap-1 mt-2 bg-primary text-primary-foreground shadow-sm"
              >
                <Download className="h-3.5 w-3.5" /> GERAR PROJETO TÉCNICO COMPLETO
              </Button>
            </div>

            {/* 2. Lista de Materiais */}
            <div className="p-3.5 rounded-xl border bg-card space-y-2 flex flex-col justify-between">
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  🧰 Lista Técnica de Materiais
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Somente a lista técnica de materiais e quantitativos (sem valores financeiros, orçamentos ou diagramas).
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => handlePrintSpecificDoc("lista_materiais")}
                disabled={generatingDoc}
                className="w-full text-xs font-bold gap-1 mt-2"
              >
                <Printer className="h-3.5 w-3.5" /> GERAR LISTA DE MATERIAIS
              </Button>
            </div>

            {/* 3. Diagrama Unifilar */}
            <div className="p-3.5 rounded-xl border bg-card space-y-2 flex flex-col justify-between">
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  ⚡ Diagrama Unifilar
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Somente o esquema unifilar do quadro com a legenda técnica de condutores e proteções.
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => handlePrintSpecificDoc("diagrama_unifilar")}
                disabled={generatingDoc}
                className="w-full text-xs font-bold gap-1 mt-2"
              >
                <Printer className="h-3.5 w-3.5" /> GERAR DIAGRAMA UNIFILAR
              </Button>
            </div>

            {/* 4. Diagrama de Disjuntores */}
            <div className="p-3.5 rounded-xl border bg-card space-y-2 flex flex-col justify-between">
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  🔌 Diagrama de Disjuntores
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Somente o esquema gráfico do trilho DIN de disjuntores e tabela de legenda de circuitos.
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() => handlePrintSpecificDoc("diagrama_disjuntores")}
                disabled={generatingDoc}
                className="w-full text-xs font-bold gap-1 mt-2"
              >
                <Printer className="h-3.5 w-3.5" /> GERAR DIAGRAMA DISJUNTORES
              </Button>
            </div>

            {/* 5. Orçamento Commercial */}
            <div className="p-3.5 rounded-xl border bg-card space-y-2 flex flex-col justify-between">
              <div>
                <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                  📄 Proposta Comercial & Orçamento
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Exclusivo com a proposta financeira: serviços, materiais do eletricista com preços, resumo e total do orçamento.
                </p>
              </div>

              <Button
                onClick={() => handlePrintSpecificDoc("orcamento")}
                disabled={generatingDoc}
                className="w-full text-xs font-bold gap-1 mt-2"
              >
                <Printer className="h-3.5 w-3.5" /> GERAR ORÇAMENTO COMERCIAL
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orçamentos Gerados & Histórico do Projeto */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" /> Orçamentos Gerados para este Projeto ({budgets.length})
          </h3>
          <ProjectBudgetsTab budgets={budgets} />
        </div>

        <div className="space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <History className="h-4 w-4 text-primary" /> Histórico de Atividades
          </h3>
          <ProjectHistoryTab historyLogs={historyLogs} />
        </div>
      </div>
    </div>
  );
}

function CheckItem({ label, isOk, onClick }: { label: string; isOk: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`p-2.5 rounded-lg border flex items-center justify-between cursor-pointer transition ${
        isOk ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200" : "bg-muted/40 hover:bg-muted"
      }`}
    >
      <span className="font-semibold text-foreground truncate">{label}</span>
      {isOk ? (
        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> OK
        </span>
      ) : (
        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
          Pendente <ExternalLink className="h-3 w-3" />
        </span>
      )}
    </div>
  );
}
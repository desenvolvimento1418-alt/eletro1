import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Printer,
  MessageCircle,
  ClipboardCheck,
  Cpu,
  Zap,
  Network,
  Tag,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { generatePdfDocument } from "@/lib/pdf/pdf-service";
import { Circuit } from "@/lib/circuit-calculator";
import { BoardConfig } from "@/lib/board-calculator";
import {
  gerarDocumento,
  DocumentType,
} from "@/lib/project-pdf-template";

import { BoardVisualView } from "@/components/project/board/BoardVisualView";
import { BreakersDiagramView } from "@/components/project/board/BreakersDiagramView";
import { SingleLineDiagramView } from "@/components/project/board/SingleLineDiagramView";
import { BreakerLabelsDialog } from "@/components/project/board/BreakerLabelsDialog";

interface ProjectBoardAndDiagramsTabProps {
  project: any;
  profile?: any;
  rooms?: any[];
  points?: any[];
  budgets?: any[];
  circuits: Circuit[];
  projVoltage: number;
  totalPowerW: number;
  totalCurrentA: number;
  suggestedMainBreaker: number;
}

export function ProjectBoardAndDiagramsTab({
  project,
  profile,
  rooms = [],
  points = [],
  budgets = [],
  circuits,
  projVoltage,
  totalPowerW,
  totalCurrentA,
  suggestedMainBreaker,
}: ProjectBoardAndDiagramsTabProps) {
  const [subTab, setSubTab] = useState<"quadro" | "disjuntores" | "unifilar">("quadro");

  const [boardConfig, setBoardConfig] = useState<BoardConfig>({
    enclosureModules: 24,
    supplyType: project?.supply_type || "monofasico",
    voltage: projVoltage,
    mainBreakerA: suggestedMainBreaker,
    hasDR: true,
    hasDPS: true,
  });

  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [labelsDialogOpen, setLabelsDialogOpen] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<DocumentType>("diagrama_unifilar");

  const handleUpdateConfig = (patch: Partial<BoardConfig>) => {
    setBoardConfig((prev) => ({ ...prev, ...patch }));
  };

  const handlePrintPDF = async () => {
    setPdfDialogOpen(false);
    try {
      const htmlContent = gerarDocumento({
        data: { project, profile, rooms, points, circuits, budgets },
        tipoDocumento: selectedDocType,
      });
      await generatePdfDocument({
        html: htmlContent,
        fileName: `${selectedDocType}_${(project?.name || "projeto").toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        title: selectedDocType.replace(/_/g, " ").toUpperCase(),
      });
    } catch (e: any) {
      toast.error(`Erro ao gerar PDF: ${e.message}`);
    }
  };

  const buildSummaryText = () => {
    let txt = `⚡ *SISTEMA ELÉTRICO & QUADRO DE DISTRIBUIÇÃO* ⚡\n`;
    txt += `Projeto: ${project.name}\n`;
    txt += `Fornecimento: ${boardConfig.supplyType.toUpperCase()} (${projVoltage}V)\n`;
    txt += `Disjuntor Geral: ${suggestedMainBreaker}A DIN | Potência Total: ${(totalPowerW / 1000).toFixed(2)} kW\n\n`;
    txt += `*CIRCUITOS DO PROJETO (${circuits.length}):*\n`;
    circuits.forEach((c) => {
      txt += `• ${c.code}: ${c.name} — [Dj ${c.breakerA}A] | Cabo ${c.cableGauge}mm² (${c.powerW}W)\n`;
    });
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Resumo técnico do quadro copiado!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex justify-between items-center no-print flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" /> Quadro & Diagramas do Sistema
          </h2>
          <p className="text-xs text-muted-foreground">
            Visualização e representação gráfica do quadro de distribuição, trilho DIN de disjuntores e diagrama unifilar.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => setLabelsDialogOpen(true)}>
            <Tag className="h-4 w-4 mr-1 text-primary" /> Etiquetas do Quadro
          </Button>
          <Button variant="outline" size="sm" onClick={copyText}>
            <ClipboardCheck className="h-4 w-4" /> Copiar Dados
          </Button>
          <Button variant="outline" size="sm" onClick={sendWhatsapp}>
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </Button>
          <Button onClick={() => setPdfDialogOpen(true)} size="sm" className="font-bold gap-1.5">
            <Printer className="h-4 w-4" /> Exportar PDF do Diagrama
          </Button>
        </div>
      </div>

      {/* SUB-TABS SELECTOR */}
      <Tabs value={subTab} onValueChange={(v: any) => setSubTab(v)}>
        <TabsList className="grid w-full grid-cols-3 gap-1 h-auto p-1 no-print">
          <TabsTrigger value="quadro" className="text-xs font-bold flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5" /> 1. Visualizar Quadro
          </TabsTrigger>
          <TabsTrigger value="disjuntores" className="text-xs font-bold flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5" /> 2. Diagrama de Disjuntores
          </TabsTrigger>
          <TabsTrigger value="unifilar" className="text-xs font-bold flex items-center gap-1.5">
            <Network className="h-3.5 w-3.5" /> 3. Diagrama Unifilar
          </TabsTrigger>
        </TabsList>

        <TabsContent value="quadro" className="pt-2">
          <BoardVisualView
            circuits={circuits}
            boardConfig={boardConfig}
            onUpdateConfig={handleUpdateConfig}
          />
        </TabsContent>

        <TabsContent value="disjuntores" className="pt-2">
          <BreakersDiagramView circuits={circuits} boardConfig={boardConfig} projectName={project?.name} />
        </TabsContent>

        <TabsContent value="unifilar" className="pt-2">
          <SingleLineDiagramView
            circuits={circuits}
            boardConfig={boardConfig}
            totalPowerW={totalPowerW}
            totalCurrentA={totalCurrentA}
          />
        </TabsContent>
      </Tabs>

      {/* DIÁLOGO DE IMPRESSÃO DE ETIQUETAS DO QUADRO */}
      <BreakerLabelsDialog
        open={labelsDialogOpen}
        onOpenChange={setLabelsDialogOpen}
        circuits={circuits}
        projectName={project?.name}
        mainBreakerA={suggestedMainBreaker}
      />

      {/* DIÁLOGO DE SELEÇÃO DE DOCUMENTO PARA IMPRESSÃO / PDF */}
      <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" /> Gerar PDF Específico
            </DialogTitle>
            <DialogDescription className="text-xs">
              Selecione o documento para gerar estritamente o conteúdo solicitado:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div>
              <Label className="text-xs font-bold">Tipo de Documento PDF</Label>
              <Select value={selectedDocType} onValueChange={(v) => setSelectedDocType(v as DocumentType)}>
                <SelectTrigger className="h-10 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="diagrama_unifilar">⚡ Somente Diagrama Unifilar</SelectItem>
                  <SelectItem value="diagrama_disjuntores">🔌 Somente Diagrama de Disjuntores</SelectItem>
                  <SelectItem value="lista_materiais">🧰 Somente Lista de Materiais</SelectItem>
                  <SelectItem value="orcamento">📄 Somente Orçamento Comercial</SelectItem>
                  <SelectItem value="projeto_completo">📘 Projeto Completo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setPdfDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handlePrintPDF} className="font-bold gap-1">
              <Printer className="h-4 w-4" /> Gerar PDF do Documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
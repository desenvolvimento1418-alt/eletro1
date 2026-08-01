import { createFileRoute, Link } from "@tanstack/react-router";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { FolderKanban, Home, Zap, ShieldCheck, Cpu, Package, DollarSign, FileCheck, Camera, Timer } from "lucide-react";
import { useProjectDetail } from "@/hooks/useProjectDetail";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { ProjectExecutionTab } from "@/components/schedule/ProjectExecutionTab";


import { ProjectHeader } from "@/components/project/ProjectHeader";
import { EditProjectDialog } from "@/components/project/EditProjectDialog";
import { ProjectSummary } from "@/components/project/ProjectSummary";
import { ProjectStepper } from "@/components/project/ProjectStepper";
import { ProjectRoomsTab } from "@/components/project/ProjectRoomsTab";
import { ProjectEquipmentTab } from "@/components/project/ProjectEquipmentTab";
import { ProjectCircuitsTab } from "@/components/project/ProjectCircuitsTab";
import { ProjectBoardAndDiagramsTab } from "@/components/project/ProjectBoardAndDiagramsTab";
import { ProjectMaterialsTab } from "@/components/project/ProjectMaterialsTab";
import { ProjectBudgetConfigTab } from "@/components/project/ProjectBudgetConfigTab";
import { ProjectReviewAndDocsTab } from "@/components/project/ProjectReviewAndDocsTab";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/projects/$id")({
  head: () => ({ meta: [{ title: "Projeto — Ajuda Eletricista Pro" }] }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = Route.useParams();
  const pData = useProjectDetail(id);

  const { p } = pData;
  if (!p) return <div className="p-4 text-sm text-muted-foreground">Carregando projeto...</div>;

  return (
    <div className="space-y-4">
      <ProjectHeader
        project={p}
        profile={pData.profile}
        rooms={pData.roomList}
        points={pData.validPointList}
        circuits={pData.calculatedCircuits}
        budgets={pData.budgets}
        onOpenEdit={pData.openEditModal}
        onDelete={() => {
          if (confirm(`Excluir permanentemente o projeto "${p.name}"?`)) {
            pData.deleteProjectDetails.mutate();
          }
        }}
        onStatusChange={(v) => pData.setStatus.mutate(v)}
      />

      <ProjectSummary
        roomsCount={pData.roomList.length}
        pointCount={pData.pointCount}
        circuitsCount={pData.calculatedCircuits.length}
        lastSaleTotal={pData.budgets[0]?.grand_total ?? 0}
        totalPowerW={pData.totalPowerW}
        totalCurrentA={pData.totalCurrentA}
        suggestedMainBreaker={pData.suggestedMainBreaker}
      />

      {/* Stepper Sequencial de 8 Etapas */}
      <ProjectStepper
        activeStep={pData.activeStep}
        onSelectStep={pData.setActiveStep}
        hasClient={!!p.clients}
        hasRooms={pData.roomList.length > 0}
        hasPoints={pData.validPointList.length > 0}
        hasCircuits={pData.calculatedCircuits.length > 0}
        hasBudgets={pData.budgets.length > 0}
      />

      <div className="no-print flex justify-end">
        <Button asChild size="sm">
          <Link to="/work-hub/$id" params={{ id: p.id }} search={{ kind: "project" as const }}>
            🏗 Central da Obra
          </Link>
        </Button>
      </div>


      {/* Tab Triggers estilo barra superior */}
      <Tabs value={pData.activeStep} onValueChange={pData.setActiveStep}>
        <TabsList className="no-print flex-wrap h-auto p-1 bg-muted/80 rounded-xl gap-1">
          <TabsTrigger value="dados" className="text-xs flex items-center gap-1.5">
            <FolderKanban className="h-3.5 w-3.5" /> 1. Projeto
          </TabsTrigger>
          <TabsTrigger value="ambientes" className="text-xs flex items-center gap-1.5">
            <Home className="h-3.5 w-3.5" /> 2. Cômodos
          </TabsTrigger>
          <TabsTrigger value="equipamentos" className="text-xs flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5" /> 3. Equipamentos
          </TabsTrigger>
          <TabsTrigger value="circuitos" className="text-xs flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> 4. Circuitos
          </TabsTrigger>
          <TabsTrigger value="diagrama" className="text-xs flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5" /> 5. Quadro
          </TabsTrigger>
          <TabsTrigger value="materiais" className="text-xs flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5" /> 6. Materiais
          </TabsTrigger>
          <TabsTrigger value="orcamento" className="text-xs flex items-center gap-1.5 font-bold text-primary">
            <DollarSign className="h-3.5 w-3.5" /> 7. Orçamento
          </TabsTrigger>
          <TabsTrigger value="documentos" className="text-xs flex items-center gap-1.5">
            <FileCheck className="h-3.5 w-3.5" /> 8. Documentos
          </TabsTrigger>
          <TabsTrigger value="fotos" className="text-xs flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" /> 📷 Fotos
          </TabsTrigger>
          <TabsTrigger value="execucao" className="text-xs flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" /> ⏱ Execução
          </TabsTrigger>
        </TabsList>


        {/* 1. DADOS DO PROJETO */}
        <TabsContent value="dados" className="pt-2">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold">1. Dados do Projeto & Cliente</h2>
                  <p className="text-xs text-muted-foreground">Informações de identificação da obra.</p>
                </div>
                <Button variant="outline" size="sm" onClick={pData.openEditModal}>
                  Editar Dados
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-muted/30 p-4 rounded-xl border">
                <div>
                  <span className="text-xs text-muted-foreground block">Nome do Projeto</span>
                  <span className="font-bold text-foreground text-base">{p.name}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Cliente Vinculado</span>
                  <span className="font-bold text-foreground text-base">{p.clients?.name || "Sem cliente"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Endereço da Obra</span>
                  <span className="font-semibold">{p.address || "Não informado"}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Padrão Elétrico / Tensão</span>
                  <span className="font-semibold">{p.supply_type?.toUpperCase()} · {p.voltage}V</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={() => pData.setActiveStep("ambientes")} className="font-bold">
                  SALVAR E PROSSEGUIR PARA CÔMODOS →
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. CÔMODOS E PONTOS */}
        <TabsContent value="ambientes" className="pt-2">
          <ProjectRoomsTab
            projectId={id}
            project={p}
            rooms={pData.roomList}
            points={pData.validPointList}
            onAddRoom={(data) => pData.addRoom.mutate(data)}
            onUpdateRoom={(rid, data) => pData.updateRoom.mutate({ rid, data })}
            onDeleteRoom={(rid) => pData.delRoom.mutate(rid)}
            onAddPoint={(roomId, form) => pData.addPoint.mutate({ roomId, ...form })}
            onUpdatePoint={(pid, patch) => pData.updatePoint.mutate({ pid, patch })}
            onDeletePoint={(pid) => pData.delPoint.mutate(pid)}
            onProceedToNextStep={() => pData.setActiveStep("equipamentos")}
            onReloadProject={pData.reloadProjectData}
          />
        </TabsContent>

        {/* 3. EQUIPAMENTOS */}
        <TabsContent value="equipamentos" className="pt-2">
          <ProjectEquipmentTab
            rooms={pData.roomList}
            points={pData.validPointList}
            onAddPoint={(roomId, form) => pData.addPoint.mutate({ roomId, ...form })}
            onUpdatePoint={(pid, patch) => pData.updatePoint.mutate({ pid, patch })}
            onDeletePoint={(pid) => pData.delPoint.mutate(pid)}
            onProceedToNextStep={() => pData.setActiveStep("circuitos")}
          />
        </TabsContent>

        {/* 4. CIRCUITOS E DIMENSIONAMENTO */}
        <TabsContent value="circuitos" className="pt-2">
          <ProjectCircuitsTab
            projectId={id}
            circuits={pData.calculatedCircuits}
            projVoltage={pData.projVoltage}
            totalPowerW={pData.totalPowerW}
            totalCurrentA={pData.totalCurrentA}
            suggestedMainBreaker={pData.suggestedMainBreaker}
            onSizingChange={pData.handleSizingChange}
          />
          <div className="flex justify-end pt-4">
            <Button onClick={() => pData.setActiveStep("diagrama")} className="font-bold">
              SALVAR E PROSSEGUIR PARA QUADRO & DIAGRAMAS →
            </Button>
          </div>
        </TabsContent>

        {/* 5. QUADRO E DIAGRAMAS */}
        <TabsContent value="diagrama" className="pt-2">
          <ProjectBoardAndDiagramsTab
            project={p}
            profile={pData.profile}
            rooms={pData.roomList}
            points={pData.validPointList}
            budgets={pData.budgets}
            circuits={pData.calculatedCircuits}
            projVoltage={pData.projVoltage}
            totalPowerW={pData.totalPowerW}
            totalCurrentA={pData.totalCurrentA}
            suggestedMainBreaker={pData.suggestedMainBreaker}
          />
          <div className="flex justify-end pt-4">
            <Button onClick={() => pData.setActiveStep("materiais")} className="font-bold">
              SALVAR E PROSSEGUIR PARA REVISÃO DE MATERIAIS →
            </Button>
          </div>
        </TabsContent>

        {/* 6. LISTA DE MATERIAIS */}
        <TabsContent value="materiais" className="pt-2">
          <ProjectMaterialsTab
            project={p}
            rooms={pData.roomList}
            points={pData.validPointList}
            catalogMaterials={pData.catalogMaterials}
            catalogServices={pData.catalogServices}
            onProceedToNextStep={() => pData.setActiveStep("orcamento")}
          />
        </TabsContent>

        {/* 7. CONFIGURAÇÃO E GERAÇÃO DO ORÇAMENTO (TELA DEDICADA) */}
        <TabsContent value="orcamento" className="pt-2">
          <ProjectBudgetConfigTab
            project={p}
            rooms={pData.roomList}
            points={pData.validPointList}
            catalogMaterials={pData.catalogMaterials}
            catalogServices={pData.catalogServices}
            generating={pData.generating}
            onSaveAndGenerateBudget={pData.handleGenerateBudget}
            onProceedToNextStep={() => pData.setActiveStep("documentos")}
          />
        </TabsContent>

        {/* 8. REVISÃO E DOCUMENTOS */}
        <TabsContent value="documentos" className="pt-2">
          <ProjectReviewAndDocsTab
            project={p}
            profile={pData.profile}
            rooms={pData.roomList}
            points={pData.validPointList}
            circuits={pData.calculatedCircuits}
            budgets={pData.budgets}
            historyLogs={pData.historyLogs}
            onNavigateToTab={(tab) => pData.setActiveStep(tab)}
          />
        </TabsContent>

        {/* 9. FOTOS DA OBRA */}
        <TabsContent value="fotos" className="pt-2">
          <WorkPhotosSection
            projectId={p.id}
            clientId={p.client_id ?? undefined}
            showAll
            allowPdfSelection
            title="Fotos da Obra"
            description="Todas as fotos do levantamento, checklist e diário de campo — por categoria e ambiente."
          />
        </TabsContent>

        {/* 10. EXECUÇÃO / CRONÔMETRO */}
        <TabsContent value="execucao" className="pt-2">
          <ProjectExecutionTab
            projectId={p.id}
            projectName={p.name}
            clientId={p.client_id}
            address={p.address}
            serviceType={p.service_type}
          />
        </TabsContent>
      </Tabs>


      <EditProjectDialog
        open={pData.editOpen}
        onOpenChange={pData.setEditOpen}
        editForm={pData.editForm}
        onFormChange={pData.setEditForm}
        onSubmit={(e) => {
          e.preventDefault();
          pData.updateProjectDetails.mutate(pData.editForm);
        }}
        isSaving={pData.updateProjectDetails.isPending}
        clients={pData.clients}
      />
    </div>
  );
}
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, Save, Wrench, CheckCircle2, ShoppingBag, FileText, ArrowRight } from "lucide-react";
import { brl } from "@/lib/format";
import { generateProjectTakeoff, SupplyResponsibility } from "@/lib/project-takeoff";
import { generateDynamicScope } from "@/lib/supply-mode";
import { ChecklistInput } from "@/lib/takeoff/takeoff-types";
import { ServiceEntry, resolveServiceEntries } from "@/lib/takeoff/service-entries";
import { ProjectServiceChecklistCard } from "./ProjectServiceChecklistCard";
import { ManualTakeoffEditor } from "@/components/takeoff/ManualTakeoffEditor";
import {
  ManualAdjustments,
  sanitizeManualAdjustments,
} from "@/lib/takeoff/manual-adjustments";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProjectBudgetConfigTabProps {
  project: any;
  rooms: any[];
  points: any[];
  catalogMaterials: any[];
  catalogServices: any[];
  generating: boolean;
  onSaveAndGenerateBudget: (config: {
    defaultMode: SupplyResponsibility;
    itemOverrides: Record<string, SupplyResponsibility>;
    services: ServiceEntry[];
    checklist: ChecklistInput;
    manual: ManualAdjustments;
  }) => void;
  onProceedToNextStep: () => void;
}

export function ProjectBudgetConfigTab({
  project,
  rooms,
  points,
  catalogMaterials,
  catalogServices,
  generating,
  onSaveAndGenerateBudget,
  onProceedToNextStep,
}: ProjectBudgetConfigTabProps) {
  const [defaultMode, setDefaultMode] = useState<SupplyResponsibility>("electrician");
  const [itemOverrides, setItemOverrides] = useState<Record<string, SupplyResponsibility>>({});
  const [isSaved, setIsSaved] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistInput>(
    (project?.checklist as ChecklistInput) || {}
  );
  const [manual, setManual] = useState<ManualAdjustments>(() =>
    sanitizeManualAdjustments((project?.checklist as any)?.manual)
  );
  const [services, setServices] = useState<ServiceEntry[]>(() =>
    resolveServiceEntries({
      checklist: project?.checklist,
      projectServiceType: project?.service_type,
    })
  );

  useEffect(() => {
    setChecklist((project?.checklist as ChecklistInput) || {});
    setManual(sanitizeManualAdjustments((project?.checklist as any)?.manual));
    setServices(
      resolveServiceEntries({
        checklist: project?.checklist,
        projectServiceType: project?.service_type,
      })
    );
  }, [project?.id]);

  // Compute live takeoff with overrides + checklist/serviços
  const autoTakeoff = generateProjectTakeoff(
    project,
    rooms,
    points,
    catalogMaterials,
    catalogServices,
    { defaultMode, itemOverrides, services, checklist }
  );

  const takeoff = generateProjectTakeoff(
    project,
    rooms,
    points,
    catalogMaterials,
    catalogServices,
    { defaultMode, itemOverrides, services, checklist, manual }
  );

  const dynamicScope = generateDynamicScope(takeoff.items, defaultMode);
  const materialItems = takeoff.items.filter((i) => i.kind === "material");

  const handleModeChange = (val: SupplyResponsibility) => {
    setDefaultMode(val);
    setItemOverrides({});
    setIsSaved(false);
  };

  const handleItemSupplyChange = (desc: string, newSupply: SupplyResponsibility) => {
    setItemOverrides((prev) => ({ ...prev, [desc]: newSupply }));
    setIsSaved(false);
  };

  const persistProjectMeta = async (
    nextServices: ServiceEntry[],
    nextChecklist: ChecklistInput,
    nextManual: ManualAdjustments = manual
  ) => {
    if (!project?.id) return;
    await supabase
      .from("projects")
      .update({
        service_type: nextServices[0]?.serviceType ?? "instalacao_nova",
        checklist: { ...nextChecklist, services: nextServices, manual: nextManual },
      } as any)
      .eq("id", project.id);
  };

  const handleManualChange = (next: ManualAdjustments) => {
    setManual(next);
    setIsSaved(false);
    void persistProjectMeta(services, checklist, next);
  };

  const handleServicesChange = (v: ServiceEntry[]) => {
    setServices(v);
    setIsSaved(false);
    void persistProjectMeta(v, checklist);
  };

  const handleChecklistChange = (v: ChecklistInput) => {
    setChecklist(v);
    setIsSaved(false);
    void persistProjectMeta(services, v);
  };

  const handleSaveConfig = () => {
    setIsSaved(true);
    toast.success("Configurações do orçamento salvas!");
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold flex items-center gap-2 text-primary">
          <DollarSign className="h-5 w-5 text-primary" /> 7. Configuração & Geração do Orçamento
        </h2>
        <p className="text-xs text-muted-foreground">
          Defina individualmente quem será responsável pelo fornecimento de cada material (Eletricista ou Cliente). Materiais atribuídos ao Cliente não terão seu valor somado ao total.
        </p>
      </div>

      {/* Diagnóstico dos serviços e da instalação existente */}
      <ProjectServiceChecklistCard
        services={services}
        checklist={checklist}
        onServicesChange={handleServicesChange}
        onChecklistChange={handleChecklistChange}
      />



      {/* Ajuste manual de serviços e materiais */}
      <ManualTakeoffEditor
        autoItems={autoTakeoff.items}
        manual={manual}
        onChange={handleManualChange}
      />

      {/* Regra Geral de Fornecimento */}
      <Card>
        <CardHeader className="pb-3 bg-muted/20 border-b">
          <CardTitle className="text-base font-bold">Modo de Fornecimento Padrão</CardTitle>
          <CardDescription className="text-xs">
            Escolha o padrão inicial para todos os materiais. Você poderá alterar item a item na tabela abaixo.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <RadioGroup
            value={defaultMode}
            onValueChange={(val) => handleModeChange(val as SupplyResponsibility)}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <div
              onClick={() => handleModeChange("electrician")}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                defaultMode === "electrician"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <RadioGroupItem value="electrician" id="mode-elec" className="mt-1" />
              <div>
                <Label htmlFor="mode-elec" className="font-bold text-sm cursor-pointer block">
                  🔘 Eletricista Fornece Tudo
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Preços dos materiais são incluídos no valor total do orçamento.
                </p>
              </div>
            </div>

            <div
              onClick={() => handleModeChange("client")}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                defaultMode === "client"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <RadioGroupItem value="client" id="mode-cli" className="mt-1" />
              <div>
                <Label htmlFor="mode-cli" className="font-bold text-sm cursor-pointer block">
                  🔘 Cliente Fornece Tudo (Somente Mão de Obra)
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Materiais entram como lista de compras sem valor. Cobra apenas mão de obra.
                </p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Atribuição Item por Item */}
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/20">
          <CardTitle className="text-base flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" /> Atribuição de Fornecimento Item por Item
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              {materialItems.length} materiais
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-muted/60 text-muted-foreground font-bold uppercase border-b">
                  <th className="py-2.5 px-3">Material / Insumo</th>
                  <th className="py-2.5 px-2 text-center">Quantidade</th>
                  <th className="py-2.5 px-3 text-center">Fornecido por</th>
                  <th className="py-2.5 px-3 text-right">Preço Un.</th>
                  <th className="py-2.5 px-3 text-right">Subtotal no Orçamento</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {materialItems.map((m) => {
                  const isClient = m.supplied_by === "client";

                  return (
                    <tr key={m.description} className="hover:bg-muted/30 transition">
                      <td className="py-2 px-3 font-semibold text-foreground">
                        {m.description}
                      </td>
                      <td className="py-2 px-2 text-center font-mono">
                        {m.quantity} {m.unit}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Select
                          value={m.supplied_by}
                          onValueChange={(val) =>
                            handleItemSupplyChange(m.description, val as SupplyResponsibility)
                          }
                        >
                          <SelectTrigger className="h-7 text-[11px] w-36 mx-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="electrician">Eletricista</SelectItem>
                            <SelectItem value="client">Cliente</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2 px-3 text-right text-muted-foreground">
                        {isClient ? <span className="italic">Cliente</span> : brl(m.unitPrice)}
                      </td>
                      <td className="py-2 px-3 text-right font-bold">
                        {isClient ? (
                          <span className="text-sky-600 dark:text-sky-400 italic">R$ 0,00 (Cliente)</span>
                        ) : (
                          <span className="text-primary">{brl(m.totalPrice)}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Escopo Dinâmico Gerado */}
      <div className="p-3.5 rounded-xl bg-muted/40 border space-y-1.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-primary" /> Escopo do Orçamento (Texto para Proposta)
        </h4>
        <p className="text-xs text-foreground leading-relaxed whitespace-pre-line bg-card p-3 rounded-lg border font-mono">
          {dynamicScope.scopeNarrative}
        </p>
      </div>

      {/* Resumo Financeiro Final */}
      <Card className="bg-primary/5 border-2 border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold flex items-center gap-2 text-primary">
            <CheckCircle2 className="h-5 w-5" /> Resumo Financeiro Recalculado
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Materiais do Eletricista:</span>
              <span className="font-bold text-foreground">
                {takeoff.materialsTotal > 0 ? brl(takeoff.materialsTotal) : "R$ 0,00"}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Materiais do Cliente (Informativo):</span>
              <span className="text-sky-600 font-semibold italic">R$ 0,00 ({takeoff.clientMaterialsCount} itens)</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Mão de Obra e Instalação:</span>
              <span className="font-bold text-foreground">{brl(takeoff.servicesTotal)}</span>
            </div>

            <div className="flex justify-between items-center pt-2 border-t font-black text-xl">
              <span className="text-foreground">TOTAL GERAL DO ORÇAMENTO:</span>
              <span className="text-primary">{brl(takeoff.grandTotal)}</span>
            </div>
          </div>

          <div className="pt-3 border-t flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={handleSaveConfig}
              className="flex-1 font-bold h-11 gap-1.5"
            >
              <Save className="h-4 w-4" /> SALVAR CONFIGURAÇÕES DO ORÇAMENTO
            </Button>

            <Button
              onClick={() => onSaveAndGenerateBudget({ defaultMode, itemOverrides, services, checklist, manual })}
              disabled={generating}
              className="flex-1 font-bold h-11 gap-1.5 bg-primary text-primary-foreground shadow-md"
            >
              <Wrench className="h-4 w-4" /> {generating ? "Gerando..." : "GERAR ORÇAMENTO OFICIAL"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* BOTÃO PROSSEGUIR */}
      <div className="pt-2 flex justify-end">
        <Button
          onClick={onProceedToNextStep}
          className="h-12 px-8 font-bold text-sm rounded-xl gap-2 shadow-md"
        >
          <span>PROSSEGUIR PARA REVISÃO E DOCUMENTOS</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, ArrowRight, ShieldCheck } from "lucide-react";
import { generateProjectTakeoff } from "@/lib/project-takeoff";
import { getSupplyLabel } from "@/lib/document-pricing-rules";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ManualTakeoffEditor } from "@/components/takeoff/ManualTakeoffEditor";
import {
  ManualAdjustments,
  sanitizeManualAdjustments,
} from "@/lib/takeoff/manual-adjustments";

interface ProjectMaterialsTabProps {
  project: any;
  rooms: any[];
  points: any[];
  catalogMaterials: any[];
  catalogServices: any[];
  onProceedToNextStep: () => void;
}

export function ProjectMaterialsTab({
  project,
  rooms,
  points,
  catalogMaterials,
  catalogServices,
  onProceedToNextStep,
}: ProjectMaterialsTabProps) {
  const [manual, setManual] = useState<ManualAdjustments>(() =>
    sanitizeManualAdjustments((project?.checklist as any)?.manual)
  );

  useEffect(() => {
    setManual(sanitizeManualAdjustments((project?.checklist as any)?.manual));
  }, [project?.id]);

  const handleManualChange = async (next: ManualAdjustments) => {
    setManual(next);
    if (!project?.id) return;
    await supabase
      .from("projects")
      .update({
        checklist: { ...((project?.checklist as any) ?? {}), manual: next },
      } as any)
      .eq("id", project.id);
  };

  // Compute technical takeoff
  const takeoff = generateProjectTakeoff(
    project,
    rooms,
    points,
    catalogMaterials,
    catalogServices,
    { defaultMode: "electrician" }
  );

  const materialItems = takeoff.items.filter((i) => i.kind === "material");

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" /> 6. Lista de Materiais do Projeto
          </h2>
          <p className="text-xs text-muted-foreground">
            Quantitativos técnicos consolidados e especificação dos materiais calculados segundo a NBR 5410.
          </p>
        </div>
      </div>

      {/* Resumo dos Quantitativos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3">
            <span className="text-muted-foreground block text-[10px] uppercase">Total Condutores</span>
            <span className="text-lg font-black text-primary">{takeoff.summary.totalCableMeters} metros</span>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3">
            <span className="text-muted-foreground block text-[10px] uppercase">Disjuntores DIN</span>
            <span className="text-lg font-black text-foreground">{takeoff.summary.totalBreakersCount} unidades</span>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3">
            <span className="text-muted-foreground block text-[10px] uppercase">Conjuntos de Tomada</span>
            <span className="text-lg font-black text-foreground">{takeoff.summary.totalOutletSets} conjuntos</span>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3">
            <span className="text-muted-foreground block text-[10px] uppercase">Módulos Totais</span>
            <span className="text-lg font-black text-foreground">{takeoff.summary.totalOutletModules} módulos</span>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Materiais Estritamente Técnica (Sem Preços) */}
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/30">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Especificação Técnica de Materiais ({materialItems.length} itens)</span>
            <span className="text-xs font-normal text-muted-foreground">
              Calculados conforme o projeto e NBR 5410
            </span>
          </CardTitle>
          <CardDescription className="text-xs">
            * Inclui margem técnica de 10% para perdas e dobras em condutores.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {materialItems.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              Nenhum material gerado. Verifique os cômodos e pontos do projeto.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-muted/60 text-muted-foreground font-bold uppercase border-b">
                    <th className="py-2.5 px-3">Item / Material</th>
                    <th className="py-2.5 px-3">Especificação / Categoria</th>
                    <th className="py-2.5 px-2 text-center">Quantidade</th>
                    <th className="py-2.5 px-2 text-center">Unidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {materialItems.map((m, idx) => (
                    <tr key={idx} className="hover:bg-muted/30 transition">
                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {m.description}
                        {m.calculationMemory && (
                          <span className="text-[10px] text-muted-foreground font-normal block font-mono">
                            {m.calculationMemory}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-muted-foreground">{m.category || "Geral"}</td>
                      <td className="py-2.5 px-2 text-center font-bold font-mono text-primary text-sm">{m.quantity}</td>
                      <td className="py-2.5 px-2 text-center font-medium text-muted-foreground">{m.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ajuste manual de serviços e materiais */}
      <ManualTakeoffEditor
        autoItems={takeoff.items}
        manual={manual}
        onChange={handleManualChange}
      />

      {/* Warning Box */}
      <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
        <span>
          Esta é a lista técnica oficial do projeto. Valores e preços de materiais são definidos na próxima etapa (<b>7. Configuração do Orçamento</b>) e exibidos exclusivamente nos <b>Orçamentos Gerados</b>.
        </span>
      </div>

      {/* BOTÃO PROSSEGUIR */}
      <div className="pt-4 flex justify-end">
        <Button
          onClick={onProceedToNextStep}
          className="h-12 px-8 font-bold text-sm rounded-xl gap-2 shadow-md"
        >
          <span>PROSSEGUIR PARA CONFIGURAÇÃO DO ORÇAMENTO</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
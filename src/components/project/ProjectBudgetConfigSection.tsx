import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Settings, SlidersHorizontal, Wrench, CheckCircle2, ShoppingBag, FileText } from "lucide-react";
import { brl } from "@/lib/format";
import { generateProjectTakeoff, SupplyResponsibility } from "@/lib/project-takeoff";
import { generateDynamicScope } from "@/lib/supply-mode";
import { CircuitSizingKey } from "@/lib/circuit-calculator";

interface ProjectBudgetConfigSectionProps {
  project: any;
  rooms: any[];
  points: any[];
  catalogMaterials: any[];
  catalogServices: any[];
  generating: boolean;
  onGenerateBudgetWithConfig: (config: {
    defaultMode: SupplyResponsibility;
    itemOverrides: Record<string, SupplyResponsibility>;
    circuitSizingMap?: Record<string, CircuitSizingKey>;
  }) => void;
}

export function ProjectBudgetConfigSection({
  project,
  rooms,
  points,
  catalogMaterials,
  catalogServices,
  generating,
  onGenerateBudgetWithConfig,
}: ProjectBudgetConfigSectionProps) {
  const [defaultMode, setDefaultMode] = useState<SupplyResponsibility>("electrician");
  const [itemOverrides, setItemOverrides] = useState<Record<string, SupplyResponsibility>>({});
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const storageKey = project?.id ? `project_circuit_sizings_${project.id}` : null;
  const [circuitSizingMap, setCircuitSizingMap] = useState<Record<string, CircuitSizingKey>>({});

  useEffect(() => {
    if (typeof window !== "undefined" && storageKey) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          setCircuitSizingMap(JSON.parse(saved));
        } catch {}
      }
    }
  }, [storageKey]);

  // Compute live takeoff summary
  const takeoff = generateProjectTakeoff(
    project,
    rooms,
    points,
    catalogMaterials,
    catalogServices,
    { defaultMode, itemOverrides, circuitSizingMap }
  );

  const dynamicScope = generateDynamicScope(takeoff.items, defaultMode);
  const materialItems = takeoff.items.filter((i) => i.kind === "material");

  const handleModeChange = (val: SupplyResponsibility) => {
    setDefaultMode(val);
    setItemOverrides({});
  };

  const handleToggleItemSupply = (itemDesc: string, newSupply: SupplyResponsibility) => {
    setItemOverrides((prev) => ({
      ...prev,
      [itemDesc]: newSupply,
    }));
  };

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200">
      <Card className="border-2 border-primary/30 bg-card shadow-md">
        <CardHeader className="pb-3 border-b bg-muted/30">
          <CardTitle className="text-lg font-bold flex items-center gap-2 text-primary">
            <Settings className="h-5 w-5 text-primary" /> ⚙️ CONFIGURAÇÃO DO ORÇAMENTO
          </CardTitle>
          <CardDescription className="text-xs">
            Defina a responsabilidade pelo fornecimento dos materiais antes de gerar a proposta comercial.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {/* Pergunta do Fornecimento */}
          <div className="space-y-3">
            <Label className="text-sm font-bold text-foreground block">
              Quem será responsável pelo fornecimento dos materiais?
            </Label>

            <RadioGroup
              value={defaultMode}
              onValueChange={(val) => handleModeChange(val as SupplyResponsibility)}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {/* Opção Eletricista */}
              <div
                onClick={() => handleModeChange("electrician")}
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                  defaultMode === "electrician"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value="electrician" id="mode-electrician" className="mt-1" />
                <div className="space-y-1">
                  <Label htmlFor="mode-electrician" className="font-bold text-sm cursor-pointer block">
                    🔘 ELETRICISTA / PROFISSIONAL
                  </Label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    O profissional fornece todos os materiais. Os preços entram no valor total do orçamento.
                  </p>
                </div>
              </div>

              {/* Opção Cliente */}
              <div
                onClick={() => handleModeChange("client")}
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-start space-x-3 ${
                  defaultMode === "client"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value="client" id="mode-client" className="mt-1" />
                <div className="space-y-1">
                  <Label htmlFor="mode-client" className="font-bold text-sm cursor-pointer block">
                    🔘 CLIENTE (Mão de Obra)
                  </Label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    O cliente compra os materiais. O sistema gera a lista de compras com preços R$ 0,00 e cobra apenas a mão de obra.
                  </p>
                </div>
              </div>
            </RadioGroup>
          </div>

          {/* Responsabilidade e contagem por bandeiras */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase block flex items-center gap-1.5">
                🟢 Materiais do Eletricista
              </span>
              <div className="text-xl font-extrabold text-foreground">
                {takeoff.materialsTotal > 0 ? brl(takeoff.materialsTotal) : "R$ 0,00"}
              </div>
              <span className="text-xs text-muted-foreground block">
                {dynamicScope.electricianItems.length} item(ns) incluídos no preço
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-1">
              <span className="text-xs font-bold text-sky-800 dark:text-sky-300 uppercase block flex items-center gap-1.5">
                🔵 Materiais do Cliente
              </span>
              <div className="text-xl font-extrabold text-sky-700 dark:text-sky-300">
                Não incluso (R$ 0,00)
              </div>
              <span className="text-xs text-muted-foreground block">
                {dynamicScope.clientItems.length} item(ns) sob responsabilidade do cliente
              </span>
            </div>
          </div>

          {/* Personalizar por Material */}
          {materialItems.length > 0 && (
            <div className="pt-2 flex items-center justify-between border-t border-border/60">
              <span className="text-xs text-muted-foreground">
                Fornecimento misto? Você pode alterar a responsabilidade item a item:
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomizeOpen(true)}
                className="text-xs font-semibold gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" /> Personalizar por Material
              </Button>
            </div>
          )}

          {/* Prévia do Escopo Dinâmico */}
          <div className="p-4 rounded-xl bg-muted/40 border space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-primary" /> Escopo do Orçamento (Gerado Automático)
            </h4>
            <p className="text-xs text-foreground leading-relaxed whitespace-pre-line bg-background p-3 rounded-lg border font-mono">
              {dynamicScope.scopeNarrative}
            </p>
          </div>

          {/* Resumo Financeiro Pré-Orçamento */}
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b pb-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" /> Resumo Financeiro Estimado
            </h4>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Materiais fornecidos pelo eletricista:</span>
                <span className="font-bold text-foreground">
                  {takeoff.materialsTotal > 0 ? brl(takeoff.materialsTotal) : "R$ 0,00"}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Mão de obra / Instalação:</span>
                <span className="font-bold text-foreground">{brl(takeoff.servicesTotal)}</span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t font-black text-lg">
                <span className="text-foreground">TOTAL DO ORÇAMENTO:</span>
                <span className="text-primary">{brl(takeoff.grandTotal)}</span>
              </div>
            </div>

            {takeoff.clientMaterialsCount > 0 && (
              <p className="text-[11px] text-muted-foreground italic pt-1 border-t border-dashed">
                * Os materiais fornecidos pelo cliente não estão incluídos no valor total deste orçamento.
              </p>
            )}
          </div>

          {/* Botão Ação Final */}
          <div className="pt-2">
            <Button
              onClick={() =>
                onGenerateBudgetWithConfig({
                  defaultMode,
                  itemOverrides,
                  circuitSizingMap,
                })
              }
              disabled={generating || points.length === 0}
              className="w-full h-12 text-base font-bold gap-2 shadow-lg shadow-primary/20"
            >
              <Wrench className="h-5 w-5" />
              {generating ? "Gerando Orçamento Técnico…" : "GERAR ORÇAMENTO"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modal Personalização de Materiais Item a Item */}
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" /> Personalizar Fornecimento por Material
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <p className="text-xs text-muted-foreground">
              Altere a responsabilidade de compra para materiais específicos. As alterações individuais têm prioridade sobre o modo padrão.
            </p>

            <div className="border rounded-lg overflow-hidden divide-y">
              {materialItems.map((item) => (
                <div
                  key={item.description}
                  className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-foreground truncate">{item.description}</div>
                    <div className="text-muted-foreground font-mono">
                      Qtd: {item.quantity} {item.unit} · Valor ref.: {brl(item.totalPrice)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant={item.supplied_by === "electrician" ? "default" : "outline"}
                      onClick={() => handleToggleItemSupply(item.description, "electrician")}
                      className="text-[11px] h-7 px-2.5"
                    >
                      Eletricista
                    </Button>

                    <Button
                      size="sm"
                      variant={item.supplied_by === "client" ? "default" : "outline"}
                      onClick={() => handleToggleItemSupply(item.description, "client")}
                      className="text-[11px] h-7 px-2.5"
                    >
                      Cliente
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setCustomizeOpen(false)}>Concluir Ajustes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
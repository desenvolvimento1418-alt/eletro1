import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { brl } from "@/lib/format";
import { normalizeSupplyMode, isItemBilled, SupplyMode } from "@/lib/supply-mode";

interface BudgetFinancialSummaryProps {
  budget: any;
  items?: any[];
  locked: boolean;
  onUpdateBudget: (patch: any) => void;
}

export function BudgetFinancialSummary({ budget, items = [], locked, onUpdateBudget }: BudgetFinancialSummaryProps) {
  const storageKeyMode = `budget_supply_mode_${budget.id}`;
  const storageKeyMargin = `budget_waste_margin_${budget.id}`;

  const [supplyMode, setSupplyMode] = useState<SupplyMode>(() =>
    normalizeSupplyMode(budget.material_supply_mode)
  );

  const [wasteMargin, setWasteMargin] = useState<number>(
    () => budget.material_waste_margin ?? 10
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMode = localStorage.getItem(storageKeyMode);
      if (savedMode) setSupplyMode(normalizeSupplyMode(savedMode));

      const savedMargin = localStorage.getItem(storageKeyMargin);
      if (savedMargin) {
        const numVal = Number(savedMargin);
        if (!isNaN(numVal) && numVal > 0) setWasteMargin(numVal);
      }
    }
  }, [storageKeyMode, storageKeyMargin]);

  const handleSupplyModeChange = (val: string) => {
    const mode = normalizeSupplyMode(val);
    setSupplyMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKeyMode, mode);
    }
  };

  const handleWasteMarginChange = (val: number) => {
    setWasteMargin(val);
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKeyMargin, String(val));
    }
  };

  // Compute materials charged from actual items when available
  const materialsChargedTotal = items.length > 0
    ? items
        .filter((it) => it.item_kind === "material" && isItemBilled(it, supplyMode))
        .reduce((s, it) => s + Number(it.total || 0), 0)
    : (supplyMode === "electrician" ? Number(budget.materials_total || 0) : 0);

  const rawMaterialsTotal = Number(budget.materials_total || 0);
  const servicesTotal = Number(budget.services_total || 0);
  const extraCost = Number(budget.extra_cost || 0);
  const discountValue = Number(budget.discount_value || 0);
  const discountType = budget.discount_type ?? "valor";

  const calculatedDiscount =
    discountValue > 0
      ? discountType === "percentual"
        ? (materialsChargedTotal + servicesTotal + extraCost) * (discountValue / 100)
        : discountValue
      : 0;

  const modeLabel =
    supplyMode === "client"
      ? "Fornecidos pelo cliente — R$ 0,00"
      : supplyMode === "mixed"
        ? `Somente itens do eletricista (total bruto ${brl(rawMaterialsTotal)})`
        : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Resumo Financeiro e Escopo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid gap-2 sm:grid-cols-2 no-print p-3 bg-muted/30 rounded-lg border">
          <div>
            <Label className="text-xs font-semibold">Fornecimento dos Materiais</Label>
            <Select
              value={supplyMode}
              onValueChange={handleSupplyModeChange}
              disabled={locked}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="electrician">Materiais fornecidos pelo eletricista</SelectItem>
                <SelectItem value="client">Materiais fornecidos pelo cliente (só mão de obra)</SelectItem>
                <SelectItem value="mixed">Fornecimento misto (marcar item a item)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground mt-1">
              {supplyMode === "client" && "Materiais listados com R$ 0,00 para referência técnica. Cobra apenas a mão de obra."}
              {supplyMode === "mixed" && "Marque em cada material se será fornecido pelo eletricista ou pelo cliente."}
              {supplyMode === "electrician" && "Materiais e mão de obra somam no total final."}
            </p>
          </div>

          <div>
            <Label className="text-xs font-semibold">Margem de Perda/Sobra Materiais (%)</Label>
            <Input
              type="number"
              disabled={locked}
              value={wasteMargin}
              onChange={(e) => handleWasteMarginChange(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <Row
            label={`Materiais${modeLabel ? ` (${modeLabel})` : ""}`}
            value={brl(materialsChargedTotal)}
          />
          <Row label="Mão de Obra / Serviços" value={brl(servicesTotal)} />

          <div className="grid gap-2 sm:grid-cols-2 no-print pt-2 border-t">
            <div>
              <Label>Custos extras / Deslocamento</Label>
              <Input
                type="number"
                step="0.01"
                disabled={locked}
                value={budget.extra_cost ?? 0}
                onChange={(e) => onUpdateBudget({ extra_cost: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Descrição do Custo Extra</Label>
              <Input
                disabled={locked}
                value={budget.extra_cost_label ?? ""}
                onChange={(e) => onUpdateBudget({ extra_cost_label: e.target.value })}
                placeholder="Ex.: Taxa de transporte / Guindaste"
              />
            </div>
            <div>
              <Label>Desconto Comercial</Label>
              <div className="flex gap-2">
                <Select
                  value={discountType}
                  onValueChange={(v) => onUpdateBudget({ discount_type: v })}
                  disabled={locked}
                >
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="valor">R$</SelectItem>
                    <SelectItem value="percentual">%</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  disabled={locked}
                  value={budget.discount_value ?? 0}
                  onChange={(e) => onUpdateBudget({ discount_value: Number(e.target.value) })}
                />
              </div>
            </div>
            <div>
              <Label>Validade da Proposta (dias)</Label>
              <Input
                type="number"
                disabled={locked}
                value={budget.validity_days ?? 15}
                onChange={(e) => onUpdateBudget({ validity_days: Number(e.target.value) })}
              />
            </div>
          </div>

          {extraCost > 0 && (
            <Row label={budget.extra_cost_label || "Custos Extras"} value={brl(extraCost)} />
          )}
          {calculatedDiscount > 0 && (
            <Row
              label={`Desconto (${discountType === "percentual" ? `${discountValue}%` : "R$"})`}
              value={`− ${brl(calculatedDiscount)}`}
            />
          )}

          <div className="border-t pt-2 flex justify-between text-lg font-bold">
            <span>TOTAL DO ORÇAMENTO</span>
            <span className="text-primary">{brl(budget.grand_total)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
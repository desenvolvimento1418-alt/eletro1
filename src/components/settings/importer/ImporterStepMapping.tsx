import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, ArrowRight } from "lucide-react";
import { PriceTableKind, RoundingRule, ColumnMapping } from "@/lib/price-table-import";

interface ImporterStepMappingProps {
  fileName?: string;
  headersCount: number;
  headers: string[];
  tableKind: PriceTableKind;
  onTableKindChange: (v: PriceTableKind) => void;
  roundingRule: RoundingRule;
  onRoundingRuleChange: (v: RoundingRule) => void;
  mapping: ColumnMapping;
  onMappingChange: (m: ColumnMapping) => void;
  onBack: () => void;
  onProcess: () => void;
}

export function ImporterStepMapping({
  fileName,
  headersCount,
  headers,
  tableKind,
  onTableKindChange,
  roundingRule,
  onRoundingRuleChange,
  mapping,
  onMappingChange,
  onBack,
  onProcess,
}: ImporterStepMappingProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" /> Configurar & Mapear Colunas ({fileName})
        </CardTitle>
        <CardDescription>
          O sistema detectou {headersCount} colunas. Confirme a correspondência abaixo:
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-muted/30 rounded-lg border">
          <div>
            <Label className="text-xs font-bold">Tipo de Conteúdo da Planilha</Label>
            <Select value={tableKind} onValueChange={onTableKindChange}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="both">Serviços e Materiais (Misto)</SelectItem>
                <SelectItem value="services">Apenas Mão de Obra / Serviços</SelectItem>
                <SelectItem value="materials">Apenas Materiais Elétricos</SelectItem>
                <SelectItem value="reference">Tabela de Referência de Mercado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-bold">Regra de Arredondamento do Preço Médio</Label>
            <Select value={roundingRule} onValueChange={onRoundingRuleChange}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">Arredondar para múltiplos de R$ 5,00 (Recomendado)</SelectItem>
                <SelectItem value="1">Arredondar para R$ 1,00 exato</SelectItem>
                <SelectItem value="10">Arredondar para R$ 10,00</SelectItem>
                <SelectItem value="50">Arredondar para R$ 50,00</SelectItem>
                <SelectItem value="none">Sem arredondamento (Valor exato da tabela)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mapeamento de Colunas</h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <ColumnSelector
              label="1. Coluna com o Nome / Descrição do Item *"
              value={mapping.nameCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, nameCol: val })}
            />

            <ColumnSelector
              label="2. Coluna com o Preço Unitário / Valor R$"
              value={mapping.priceCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, priceCol: val })}
            />

            <ColumnSelector
              label="3. Coluna com o Preço Médio (Opcional)"
              value={mapping.avgPriceCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, avgPriceCol: val })}
            />

            <ColumnSelector
              label="4. Coluna com Categoria / Setor"
              value={mapping.categoryCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, categoryCol: val })}
            />

            <ColumnSelector
              label="5. Coluna com Unidade (un, m, pt...)"
              value={mapping.unitCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, unitCol: val })}
            />

            <ColumnSelector
              label="6. Coluna com Preço Mínimo (Opcional)"
              value={mapping.minPriceCol}
              headers={headers}
              onChange={(val) => onMappingChange({ ...mapping, minPriceCol: val })}
            />
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <Button variant="outline" onClick={onBack}>Voltar</Button>
          <Button onClick={onProcess} className="gap-1">
            Processar Pré-visualização <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ColumnSelector({
  label,
  value,
  headers,
  onChange,
}: {
  label: string;
  value: string;
  headers: string[];
  onChange: (val: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] font-semibold">{label}</Label>
      <Select value={value || "none"} onValueChange={(v) => onChange(v === "none" ? "" : v)}>
        <SelectTrigger className="h-8">
          <SelectValue placeholder="Selecione a coluna..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">-- Não utilizar --</SelectItem>
          {headers.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
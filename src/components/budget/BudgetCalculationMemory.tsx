import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

interface BudgetCalculationMemoryProps {
  items: any[];
}

export function BudgetCalculationMemory({ items }: BudgetCalculationMemoryProps) {
  return (
    <Card className="no-print border-primary/30 bg-primary/5 my-3">
      <CardHeader className="py-3">
        <CardTitle className="text-sm font-bold text-primary flex items-center gap-2">
          <Info className="h-4 w-4" /> Memória de Cálculo & Detalhamento dos Itens (NBR 5410)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs text-muted-foreground pt-0">
        <p className="leading-relaxed">
          Os quantitativos deste orçamento foram calculados automaticamente pela Engine de Levantamento baseando-se na distância dos cômodos ao Quadro de Distribuição (QDF), número de condutores por circuito e acréscimo de 10% de margem técnica para perdas em curvas e sobras de caixa.
        </p>
        <div className="divide-y border rounded bg-background p-2 max-h-48 overflow-y-auto">
          {items.map((it) => (
            <div key={it.id} className="py-1.5 flex justify-between gap-2">
              <span className="font-semibold text-foreground">{it.description}</span>
              <span className="font-mono text-primary font-bold">
                {it.quantity} {it.unit}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
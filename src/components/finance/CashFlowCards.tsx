import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { brl } from "@/lib/format";
import type { CashFlow, Profitability } from "@/lib/finance";

/** Fluxo de caixa real da obra: entradas x saídas. */
export function CashFlowCard({ cash }: { cash: CashFlow }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">🔄 Fluxo de caixa</CardTitle>
        <CardDescription>Entradas recebidas menos saídas lançadas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Box label="Entradas" value={brl(cash.inflow)} className="text-success" />
          <Box label="Saídas" value={brl(cash.outflow)} className="text-destructive" />
          <Box
            label="Saldo atual"
            value={brl(cash.balance)}
            className={cash.balance >= 0 ? "text-success" : "text-destructive"}
          />
        </div>
        {cash.byCategory.length > 0 && (
          <div className="space-y-1 rounded-md border p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Saídas por categoria</p>
            {cash.byCategory.map((c) => (
              <div key={c.name} className="flex justify-between text-sm">
                <span className="truncate text-muted-foreground">{c.name}</span>
                <span className="font-medium">{brl(c.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Resultado da obra: vendido, custos, lucro e margem. */
export function ProfitabilityCard({ profit }: { profit: Profitability }) {
  const positive = profit.profit >= 0;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">📈 Rentabilidade da obra</CardTitle>
        <CardDescription>Valor vendido descontando custos e despesas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1 text-sm">
          <Row label="Valor vendido" value={brl(profit.sold)} />
          <Row label="(-) Custos e despesas" value={brl(profit.costs)} className="text-destructive" />
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <span>= Lucro estimado</span>
            <span className={positive ? "text-success" : "text-destructive"}>{brl(profit.profit)}</span>
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Margem</span>
            <span className="font-semibold text-foreground">{profit.margin}%</span>
          </div>
          <Progress value={Math.max(0, Math.min(100, profit.margin))} className="h-2" />
        </div>
      </CardContent>
    </Card>
  );
}

function Box({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold ${className}`}>{value}</p>
    </div>
  );
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium ${className}`}>{value}</span>
    </div>
  );
}

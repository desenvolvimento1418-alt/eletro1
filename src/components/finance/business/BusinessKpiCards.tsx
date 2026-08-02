import { Card, CardContent } from "@/components/ui/card";
import { brl } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BusinessKpis } from "@/lib/finance-business";

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <Card>
      <CardContent className="p-3">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={cn("mt-1 truncate text-lg font-bold", tone)}>{value}</p>
        {hint ? <p className="truncate text-[11px] text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

/** Cartões de indicadores gerais do negócio. */
export function BusinessKpiCards({ kpis }: { kpis: BusinessKpis }) {
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <Kpi label="Faturamento" value={brl(kpis.revenue)} hint={`${kpis.worksCount} obras · ${kpis.budgetsCount} orçamentos`} />
      <Kpi label="Recebido" value={brl(kpis.received)} tone="text-success" />
      <Kpi label="Pendente" value={brl(kpis.pending)} tone="text-destructive" />
      <Kpi label="Despesas" value={brl(kpis.expenses)} />
      <Kpi label="Lucro estimado" value={brl(kpis.profit)} tone={kpis.profit >= 0 ? "text-success" : "text-destructive"} />
      <Kpi label="Margem" value={`${kpis.margin}%`} />
      <Kpi label="Ticket médio" value={brl(kpis.averageTicket)} hint={`${kpis.clientsCount} clientes`} />
      <Kpi
        label="Serviço mais rentável"
        value={kpis.topService?.name ?? "—"}
        hint={kpis.topService ? brl(kpis.topService.profit) : undefined}
      />
    </div>
  );
}

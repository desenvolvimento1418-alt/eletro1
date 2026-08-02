import { Progress } from "@/components/ui/progress";
import { brl } from "@/lib/format";
import { financeAlerts, type WorkFinance } from "@/lib/finance";

/** Resumo compacto de recebimento usado em cards e listas. */
export function FinanceMiniSummary({ finance, showAlerts = true }: { finance: WorkFinance | null; showAlerts?: boolean }) {
  if (!finance) return null;
  if (finance.contracted <= 0 && finance.received <= 0) return null;
  const alerts = showAlerts ? financeAlerts(finance) : [];

  return (
    <div className="space-y-1.5 rounded-lg border bg-muted/40 p-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <p className="truncate text-xs font-semibold">
          {brl(finance.received)} <span className="text-muted-foreground">/ {brl(finance.contracted)}</span>
        </p>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${finance.status.className}`}>
          {finance.status.emoji} {finance.percent}%
        </span>
      </div>
      <Progress value={finance.percent} className="h-1.5" />
      <p className="text-[11px] text-muted-foreground">
        Saldo: <span className="font-semibold text-foreground">{brl(finance.pending)}</span>
      </p>
      {alerts.length > 0 && (
        <p className="text-[11px] font-medium text-warning">⚠ {alerts[0]}</p>
      )}
    </div>
  );
}

/** Selo de status financeiro (não recebido / parcial / quitado). */
export function FinanceStatusBadge({ finance }: { finance: WorkFinance }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${finance.status.className}`}>
      {finance.status.emoji} {finance.status.label}
    </span>
  );
}

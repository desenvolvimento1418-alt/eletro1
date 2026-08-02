import { Link } from "@tanstack/react-router";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { brl, dateBR } from "@/lib/format";
import type { CashFlow, FinanceTotals, Profitability, ReceivableRow } from "@/lib/finance";
import type { ProjectFinance } from "@/hooks/useFinanceOverview";

type Props = {
  totals: FinanceTotals;
  monthly: { name: string; amount: number }[];
  byClient: { name: string; amount: number }[];
  alerts: ProjectFinance[];
  cashFlow?: CashFlow;
  profitability?: Profitability;
  upcoming?: ReceivableRow[];
  overdue?: ReceivableRow[];
  works?: ProjectFinance[];
};

/** Indicadores e gráficos de recebimento exibidos na Home. */
export function FinanceOverviewSection({ totals, monthly, byClient, alerts, cashFlow, profitability, upcoming = [], overdue = [], works = [] }: Props) {
  const percent = totals.sold > 0 ? Math.min(100, Math.round((totals.received / totals.sold) * 100)) : 0;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-muted-foreground">Controle de recebimentos</h2>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Metric label="Total vendido" value={brl(totals.sold)} />
        <Metric label="Total recebido" value={brl(totals.received)} className="text-success" />
        <Metric label="Total pendente" value={brl(totals.pending)} className="text-destructive" />
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Recebido do total contratado</span>
            <span className="font-semibold text-foreground">{percent}%</span>
          </div>
          <Progress value={percent} className="h-2" />
          <div className="grid grid-cols-3 gap-2 text-center">
            <Count label="🔴 Em aberto" value={totals.counts.open} />
            <Count label="🟡 Parciais" value={totals.counts.partial} />
            <Count label="🟢 Quitadas" value={totals.counts.settled} />
          </div>
        </CardContent>
      </Card>

      {alerts.length > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">⚠ Obras com pagamento pendente</CardTitle>
            <CardDescription>Saldos em aberto ordenados pelos mais antigos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map((a) => (
              <Link
                key={a.projectId}
                to="/work-hub/$id"
                params={{ id: a.projectId }}
                search={{ kind: "project" as const }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-card p-3 transition-colors hover:border-primary/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{a.clientName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {a.projectName} ·{" "}
                    {a.daysPending > 15 ? `pendente há ${a.daysPending} dias` : a.status.label}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-destructive">{brl(a.pending)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {(cashFlow || profitability) && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cashFlow && <Metric label="Entradas" value={brl(cashFlow.inflow)} className="text-success" />}
          {cashFlow && <Metric label="Saídas / despesas" value={brl(cashFlow.outflow)} className="text-destructive" />}
          {cashFlow && (
            <Metric
              label="Saldo em caixa"
              value={brl(cashFlow.balance)}
              className={cashFlow.balance >= 0 ? "text-success" : "text-destructive"}
            />
          )}
          {profitability && <Metric label={`Lucro (margem ${profitability.margin}%)`} value={brl(profitability.profit)} />}
        </div>
      )}

      {(upcoming.length > 0 || overdue.length > 0) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">📅 Recebimentos previstos</CardTitle>
            <CardDescription>
              {overdue.length > 0 ? `${overdue.length} em atraso · ` : ""}
              {upcoming.length} nos próximos 30 dias.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...overdue, ...upcoming].slice(0, 6).map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                <p className="truncate text-xs text-muted-foreground">
                  {dateBR(r.due_date)}
                  {r.notes ? ` • ${r.notes}` : ""}
                </p>
                <span className="shrink-0 text-sm font-bold">{brl(Number(r.amount))}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {works.length > 0 && <ClientFinanceCard works={works} />}

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Recebimentos por mês" data={monthly} color="oklch(0.62 0.16 150)" empty="Nenhum recebimento registrado." />
        <ChartCard title="Recebimentos por cliente" data={byClient} color="oklch(0.55 0.14 258)" empty="Nenhum cliente com recebimento." />
      </div>
    </section>
  );
}

/** Situação financeira consolidada por cliente. */
function ClientFinanceCard({ works }: { works: ProjectFinance[] }) {
  const map = new Map<string, { name: string; contracted: number; received: number; pending: number }>();
  for (const w of works) {
    if (w.contracted <= 0 && w.received <= 0) continue;
    const key = w.clientId ?? "sem-cliente";
    const row = map.get(key) ?? { name: w.clientName, contracted: 0, received: 0, pending: 0 };
    row.contracted += w.contracted;
    row.received += w.received;
    row.pending += w.pending;
    map.set(key, row);
  }
  const rows = [...map.values()].sort((a, b) => b.pending - a.pending);
  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">👤 Situação por cliente</CardTitle>
        <CardDescription>Contratado, recebido e pendente de cada cliente.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map((r) => (
          <div key={r.name} className="rounded-lg border p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-semibold">{r.name}</p>
              <span className={`shrink-0 text-sm font-bold ${r.pending > 0 ? "text-destructive" : "text-success"}`}>
                {r.pending > 0 ? `${brl(r.pending)} a receber` : "Quitado"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Contratado {brl(r.contracted)} • Recebido {brl(r.received)}
            </p>
            <Progress
              value={r.contracted > 0 ? Math.min(100, Math.round((r.received / r.contracted) * 100)) : 0}
              className="mt-2 h-1.5"
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  data,
  color,
  empty,
}: {
  title: string;
  data: { name: string; amount: number }[];
  color: string;
  empty: string;
}) {
  const total = data.reduce((s, d) => s + d.amount, 0);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} width={64} tickFormatter={(v) => brl(Number(v))} />
                <Tooltip formatter={(v) => brl(Number(v))} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-3">
        <p className={`truncate text-lg font-bold ${className}`}>{value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border p-2">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

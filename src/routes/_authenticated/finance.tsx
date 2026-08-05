import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useFinanceOverview } from "@/hooks/useFinanceOverview";
import { brl, dateBR } from "@/lib/format";
import { expenseCategoryLabel } from "@/lib/finance";
import {
  PERIODS,
  buildBusinessAlerts,
  buildBusinessKpis,
  buildMonthlySeries,
  expensesByCategory,
  inRange,
  monthComparison,
  periodRange,
  type PeriodKey,
} from "@/lib/finance-business";
import { BusinessKpiCards } from "@/components/finance/business/BusinessKpiCards";
import { AccountsReceivableTable } from "@/components/finance/business/AccountsReceivableTable";
import { BusinessCharts } from "@/components/finance/business/BusinessCharts";
import { FinanceReportsCard } from "@/components/finance/business/FinanceReportsCard";

export const Route = createFileRoute("/_authenticated/finance")({
  head: () => ({
    meta: [
      { title: "Financeiro — Gestão elétrica" },
      { name: "description", content: "Visão geral financeira do negócio: recebimentos, despesas, fluxo de caixa e indicadores." },
      { property: "og:title", content: "Financeiro — Gestão elétrica" },
      { property: "og:description", content: "Consolide obras, clientes, pagamentos e despesas em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FinancePage,
});

function FinancePage() {
  const { data, isLoading } = useFinanceOverview();
  const { data: profile } = useQuery({
    queryKey: ["profile-finance"],
    queryFn: async () => (await supabase.from("profiles").select("*").maybeSingle()).data,
  });

  const [period, setPeriod] = useState<PeriodKey>("mes");
  const range = useMemo(() => periodRange(period), [period]);

  const view = useMemo(() => {
    if (!data) return null;
    const payments = data.payments.filter((p) => inRange(p.paid_at, range));
    const expenses = data.expenses.filter((e) => inRange(e.spent_at, range));
    const kpis = buildBusinessKpis(data.works, payments, expenses, data.clientsCount, data.budgetsCount);
    const monthly = buildMonthlySeries(data.payments, data.expenses, data.works, 6);
    return {
      payments,
      expenses,
      kpis,
      monthly,
      comparison: monthComparison(monthly),
      categories: expensesByCategory(expenses),
      alerts: buildBusinessAlerts(data.works, data.receivables, brl, dateBR),
    };
  }, [data, range]);

  if (isLoading || !data || !view) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-56" />
      </div>
    );
  }

  const balance = view.kpis.received - view.kpis.expenses;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-3 pb-24 sm:p-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold">💰 Financeiro</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral do negócio — {range.label.toLowerCase()} · somente projetos e orçamentos ativos
        </p>
        <Button asChild size="sm" variant="outline" className="mt-1">
          <Link to="/finance-audit">🔎 Auditoria Financeira</Link>
        </Button>
      </header>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {PERIODS.filter((p) => p.value !== "custom").map((p) => (
          <Button
            key={p.value}
            size="sm"
            variant={period === p.value ? "default" : "outline"}
            className="shrink-0"
            onClick={() => setPeriod(p.value)}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="dashboard">Resumo</TabsTrigger>
          <TabsTrigger value="receber">A receber</TabsTrigger>
          <TabsTrigger value="pagar">A pagar</TabsTrigger>
          <TabsTrigger value="fluxo">Fluxo</TabsTrigger>
          <TabsTrigger value="indicadores">Indicadores</TabsTrigger>
          <TabsTrigger value="clientes">Clientes</TabsTrigger>
          <TabsTrigger value="alertas">Alertas</TabsTrigger>
          <TabsTrigger value="relatorios">Relatórios</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-3 space-y-3">
          <BusinessKpiCards kpis={view.kpis} />
          <BusinessCharts monthly={view.monthly} categories={view.categories} byClient={data.byClient} />
        </TabsContent>

        <TabsContent value="receber" className="mt-3">
          <AccountsReceivableTable works={data.works} />
        </TabsContent>

        <TabsContent value="pagar" className="mt-3 space-y-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase text-muted-foreground">Total de despesas no período</p>
              <p className="text-2xl font-bold text-destructive">{brl(view.kpis.expenses)}</p>
              <p className="text-xs text-muted-foreground">{view.expenses.length} lançamento(s)</p>
            </CardContent>
          </Card>
          {view.expenses.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">
                Nenhuma despesa no período. Lance despesas na Central da Obra.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {view.expenses.map((e) => (
                <Card key={e.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{e.description}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {expenseCategoryLabel(e.category)} · {dateBR(e.spent_at)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-destructive">{brl(Number(e.amount) || 0)}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fluxo" className="mt-3 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Card>
              <CardContent className="p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Entradas</p>
                <p className="text-base font-bold text-success">{brl(view.kpis.received)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Saídas</p>
                <p className="text-base font-bold text-destructive">{brl(view.kpis.expenses)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-[11px] uppercase text-muted-foreground">Saldo</p>
                <p className={`text-base font-bold ${balance >= 0 ? "text-success" : "text-destructive"}`}>{brl(balance)}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Entradas do período</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-4 pt-0">
              {view.payments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum recebimento no período.</p>
              ) : (
                view.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 border-b pb-2 text-sm last:border-0">
                    <span className="truncate text-muted-foreground">
                      {dateBR(p.paid_at)} {p.notes ? `· ${p.notes}` : ""}
                    </span>
                    <span className="shrink-0 font-semibold text-success">{brl(Number(p.amount) || 0)}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="indicadores" className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Metric label="Ticket médio" value={brl(view.kpis.averageTicket)} />
            <Metric label="Lucro médio por obra" value={brl(view.kpis.averageProfit)} />
            <Metric label="Margem" value={`${view.kpis.margin}%`} />
            <Metric label="Obras com valor" value={String(view.kpis.worksCount)} />
            <Metric label="Clientes ativos" value={String(view.kpis.clientsCount)} />
            <Metric label="Orçamentos ativos" value={String(view.kpis.budgetsCount)} />
            <Metric label="Serviço mais rentável" value={view.kpis.topService?.name ?? "—"} />
            <Metric label="Cliente que mais gera receita" value={view.kpis.topClient?.name ?? "—"} />
            <Metric
              label="Mês atual x anterior"
              value={view.comparison ? `${view.comparison.percent > 0 ? "+" : ""}${view.comparison.percent}%` : "—"}
            />
          </div>
          {view.comparison ? (
            <Card>
              <CardContent className="p-4 text-sm">
                <p>
                  {view.comparison.current.name}: <strong>{brl(view.comparison.current.received)}</strong> · {view.comparison.previous.name}:{" "}
                  <strong>{brl(view.comparison.previous.received)}</strong>
                </p>
                <p className={view.comparison.diff >= 0 ? "text-success" : "text-destructive"}>
                  {view.comparison.diff >= 0 ? "▲" : "▼"} {brl(Math.abs(view.comparison.diff))} em relação ao mês anterior
                </p>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="clientes" className="mt-3 space-y-2">
          {data.byClient.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhum recebimento registrado.</CardContent>
            </Card>
          ) : (
            data.byClient.map((c) => {
              const works = data.works.filter((w) => w.clientName === c.name);
              const pending = works.reduce((s, w) => s + w.pending, 0);
              return (
                <Card key={c.name}>
                  <CardContent className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {works.length} obra(s) · pendente {brl(pending)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-success">{brl(c.amount)}</span>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="alertas" className="mt-3 space-y-2">
          {view.alerts.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhum alerta financeiro. 🎉</CardContent>
            </Card>
          ) : (
            view.alerts.map((a) => (
              <Card key={a.id}>
                <CardContent className="flex gap-3 p-3">
                  <span className="text-lg">{a.emoji}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.detail}</p>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="relatorios" className="mt-3">
          <FinanceReportsCard
            context={{
              profile,
              periodLabel: range.label,
              kpis: view.kpis,
              works: data.works,
              payments: view.payments,
              expenses: view.expenses,
              monthly: view.monthly,
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-3">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-base font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}

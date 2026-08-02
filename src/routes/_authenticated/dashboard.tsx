import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { OngoingWorksCard, type OngoingWork } from "@/components/dashboard/OngoingWorksCard";
import { FinanceOverviewSection } from "@/components/dashboard/FinanceOverviewSection";
import { useFinanceOverview } from "@/hooks/useFinanceOverview";
import { workStatusMeta } from "@/lib/work-schedule";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus, Play, CalendarDays, FolderKanban, Camera, Search,
  Hammer, FileClock, Wallet, ShieldCheck, ChevronRight, Zap, HardHat,
} from "lucide-react";
import { brl, STATUS_LABELS } from "@/lib/format";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { SalesGoalWidget } from "@/components/dashboard/SalesGoalWidget";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Início — Ajuda Eletricista Pro" },
      { name: "description", content: "Resumo do dia, obras, orçamentos e últimos projetos do eletricista." },
      { property: "og:title", content: "Início — Ajuda Eletricista Pro" },
      { property: "og:description", content: "Resumo do dia, obras, orçamentos e últimos projetos." },
    ],
  }),
  component: Dashboard,
});

const PROGRESS_BY_STATUS: Record<string, number> = {
  rascunho: 10,
  levantamento: 25,
  dimensionamento: 45,
  orcamento: 60,
  aprovado: 70,
  em_execucao: 85,
  finalizado: 100,
  concluido: 100,
  cancelado: 0,
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

function Dashboard() {
  const today = new Date().toISOString().slice(0, 10);

  const home = useQuery({
    queryKey: ["home-summary", today],
    queryFn: async () => {
      const [profile, schedulesToday, running, budgets, orders, recentProjects] = await Promise.all([
        supabase.from("profiles").select("full_name,company_name").maybeSingle(),
        supabase.from("work_schedules").select("id,title,status,scheduled_date,start_time,project_id").eq("scheduled_date", today),
        supabase.from("work_schedules").select("id,title,status,project_id").in("status", ["em_andamento", "pausada"]).limit(10),
        supabase.from("budgets").select("id,status,grand_total,project_id"),
        supabase.from("service_orders").select("id,os_number,warranty_months,issued_at,status"),
        supabase
          .from("projects")
          .select("id,name,status,service_type,created_at,client_id, clients(name)")
          .order("created_at", { ascending: false })
          .limit(6),
      ]);

      const b = budgets.data ?? [];
      const now = Date.now();
      const warrantiesSoon = (orders.data ?? []).filter((o) => {
        if (!o.issued_at || !o.warranty_months) return false;
        const end = new Date(o.issued_at);
        end.setMonth(end.getMonth() + Number(o.warranty_months));
        const diff = end.getTime() - now;
        return diff > 0 && diff < 60 * 24 * 3600 * 1000;
      }).length;

      const budgetByProject = new Map<string, number>();
      for (const x of b) {
        if (x.project_id) budgetByProject.set(x.project_id, Math.max(budgetByProject.get(x.project_id) ?? 0, Number(x.grand_total || 0)));
      }

      return {
        name: profile.data?.full_name || profile.data?.company_name || "Eletricista",
        todayWorks: schedulesToday.data ?? [],
        running: running.data ?? [],
        waitingBudgets: b.filter((x) => ["enviado", "visualizado", "pendente", "em_negociacao"].includes(x.status)),
        receivable: b
          .filter((x) => ["aprovado", "assinado"].includes(x.status))
          .reduce((s, x) => s + Number(x.grand_total || 0), 0),
        approvedTotal: b.filter((x) => ["aprovado", "assinado"].includes(x.status)).reduce((s, x) => s + Number(x.grand_total || 0), 0),
        pendingTotal: b
          .filter((x) => ["enviado", "visualizado", "rascunho"].includes(x.status))
          .reduce((s, x) => s + Number(x.grand_total || 0), 0),
        counts: {
          orcElab: b.filter((x) => x.status === "rascunho").length,
          orcEnv: b.filter((x) => x.status === "enviado" || x.status === "visualizado").length,
          orcApr: b.filter((x) => x.status === "aprovado" || x.status === "assinado").length,
          orcRec: b.filter((x) => x.status === "recusado" || x.status === "cancelado").length,
        },
        warrantiesSoon,
        recentProjects: (recentProjects.data ?? []).map((p: any) => ({
          ...p,
          value: budgetByProject.get(p.id) ?? 0,
        })),
      };
    },
  });

  const s = home.data;
  const continueWork = s?.running?.[0];
  const financeQuery = useFinanceOverview();
  const fin = financeQuery.data;

  const ongoingWorks: OngoingWork[] = (s?.running ?? []).slice(0, 4).map((w: any) => {
    const meta = workStatusMeta(w.status);
    return {
      id: w.id,
      projectId: w.project_id ?? null,
      client: w.title,
      serviceType: w.service_type ?? null,
      statusLabel: meta.label,
      statusClass: meta.badge,
      percent: w.status === "em_andamento" ? 60 : 40,
      finance: w.project_id ? fin?.byProject.get(w.project_id) ?? null : null,
    };
  });

  const statusData = [
    { name: "Rascunho", value: s?.counts.orcElab ?? 0, color: "oklch(0.65 0.05 250)" },
    { name: "Enviado", value: s?.counts.orcEnv ?? 0, color: "oklch(0.55 0.14 258)" },
    { name: "Aprovado", value: s?.counts.orcApr ?? 0, color: "oklch(0.62 0.16 150)" },
    { name: "Recusado", value: s?.counts.orcRec ?? 0, color: "oklch(0.58 0.22 27)" },
  ];
  const financialData = [
    { name: "Pendente / Em Aberto", amount: s?.pendingTotal ?? 0, fill: "oklch(0.55 0.14 258)" },
    { name: "Aprovado / Vendas", amount: s?.approvedTotal ?? 0, fill: "oklch(0.62 0.16 150)" },
  ];

  if (home.isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden">
      {/* Saudação */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{greeting()},</p>
          <h1 className="truncate text-2xl font-bold sm:text-3xl">{s?.name ?? "..."}</h1>
        </div>
        <Zap className="h-8 w-8 shrink-0 fill-accent text-accent" />
      </header>

      {/* Resumo do dia */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Resumo do dia</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <SummaryCard to="/schedule" icon={CalendarDays} label="Obras de hoje" value={s?.todayWorks.length ?? 0} />
          <SummaryCard to="/schedule" icon={Hammer} label="Em andamento" value={s?.running.length ?? 0} />
          <SummaryCard to="/budgets" icon={FileClock} label="Orç. aguardando" value={s?.waitingBudgets.length ?? 0} />
          <SummaryCard to="/budgets" icon={Wallet} label="A receber" value={brl(s?.receivable ?? 0)} small />
          <SummaryCard to="/service-orders" icon={ShieldCheck} label="Garantias próximas" value={s?.warrantiesSoon ?? 0} />
        </div>
      </section>

      {ongoingWorks.length > 0 && <OngoingWorksCard works={ongoingWorks} />}

      {/* Ações rápidas */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Ações rápidas</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <BigAction to="/projects" icon={Plus} label="Novo Projeto" primary />
          {continueWork ? (
            <BigAction to="/work-hub/$id" params={{ id: continueWork.id }} icon={Play} label="Continuar Obra" />
          ) : (
            <BigAction to="/schedule" icon={Play} label="Continuar Obra" />
          )}
          <BigAction to="/schedule" icon={CalendarDays} label="Agenda" />
          <BigAction to="/projects" icon={FolderKanban} label="Projetos" />
          <BigAction to="/projects" icon={HardHat} label="Central da Obra" />
          <BigAction to="/field-mode" icon={Camera} label="Registrar Foto" />
          <BigAction to="/clients" icon={Search} label="Buscar Cliente" />
        </div>
      </section>

      {/* Últimos projetos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Últimos projetos</h2>
          <Link to="/projects" className="shrink-0 text-xs font-medium text-primary hover:underline">
            Ver todos
          </Link>
        </div>

        {s && s.recentProjects.length === 0 && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              Nenhum projeto ainda. Comece criando um novo projeto.
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {s?.recentProjects.map((p: any) => {
            const progress = PROGRESS_BY_STATUS[p.status] ?? 20;
            return (
              <Card key={p.id} className="overflow-hidden">
                <CardContent className="space-y-3 p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p.clients?.name ?? "Sem cliente"}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.name}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-[10px] font-medium text-secondary-foreground">
                      {STATUS_LABELS[p.status] ?? p.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                    <p className="truncate text-xs text-muted-foreground">
                      {p.service_type ? String(p.service_type).replace(/_/g, " ") : "Serviço não informado"}
                    </p>
                    <p className="shrink-0 text-sm font-bold">{brl(p.value)}</p>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="text-[11px] text-muted-foreground">{progress}% concluído</p>
                  </div>

                  <Button asChild size="sm" className="w-full">
                    <Link to="/projects/$id" params={{ id: p.id }}>
                      Abrir <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {fin && (
        <FinanceOverviewSection
          totals={fin.totals}
          monthly={fin.monthly}
          byClient={fin.byClient}
          alerts={fin.alerts}
          cashFlow={fin.cashFlow}
          profitability={fin.profitability}
          upcoming={fin.upcoming}
          overdue={fin.overdue}
          works={fin.works}
        />
      )}

      <SalesGoalWidget currentSales={s?.approvedTotal ?? 0} />
      <DashboardCharts statusData={statusData} financialData={financialData} />
    </div>
  );
}

function SummaryCard({
  to,
  icon: Icon,
  label,
  value,
  small,
}: {
  to: string;
  icon: typeof Wallet;
  label: string;
  value: string | number;
  small?: boolean;
}) {
  return (
    <Link to={to} className="min-w-0">
      <Card className="h-full transition-colors hover:border-primary/40">
        <CardContent className="space-y-1 p-3">
          <Icon className="h-4 w-4 text-primary" />
          <p className={small ? "truncate text-base font-bold" : "text-2xl font-bold"}>{value}</p>
          <p className="truncate text-[11px] text-muted-foreground">{label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function BigAction({
  to,
  params,
  icon: Icon,
  label,
  primary,
}: {
  to: string;
  params?: Record<string, string>;
  icon: typeof Plus;
  label: string;
  primary?: boolean;
}) {
  return (
    <Link
      to={to}
      params={params as never}
      className={
        "flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-colors " +
        (primary
          ? "border-transparent bg-primary text-primary-foreground hover:opacity-90"
          : "border-border bg-card hover:bg-muted")
      }
    >
      <Icon className="h-6 w-6 shrink-0" />
      <span className="w-full truncate text-xs font-semibold">{label}</span>
    </Link>
  );
}

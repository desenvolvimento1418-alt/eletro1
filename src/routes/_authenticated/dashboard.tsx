import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, FolderKanban, FileText, CheckCircle2, Zap, Plus, Package, Wrench, Calculator, ArrowUpRight, Smartphone } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { SalesGoalWidget } from "@/components/dashboard/SalesGoalWidget";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Painel — Ajuda Eletricista Pro" }, { name: "description", content: "Visão geral dos seus projetos e orçamentos." }] }),
  component: Dashboard,
});

function Dashboard() {
  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [projects, clients, budgets, recentProjects, recentBudgets] = await Promise.all([
        supabase.from("projects").select("id,status", { count: "exact" }),
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("budgets").select("id,status,grand_total"),
        supabase.from("projects").select("id,name,status,created_at,client_id, clients(name)").order("created_at", { ascending: false }).limit(5),
        supabase.from("budgets").select("id,title,status,grand_total,created_at").order("created_at", { ascending: false }).limit(5),
      ]);
      const p = projects.data ?? [];
      const b = budgets.data ?? [];
      return {
        totalProjects: projects.count ?? 0,
        totalClients: clients.count ?? 0,
        levantamento: p.filter((x) => x.status === "levantamento" || x.status === "rascunho").length,
        orcElab: b.filter((x) => x.status === "rascunho").length,
        orcEnv: b.filter((x) => x.status === "enviado" || x.status === "visualizado").length,
        orcApr: b.filter((x) => x.status === "aprovado").length,
        orcRec: b.filter((x) => x.status === "recusado" || x.status === "cancelado").length,
        obrasExec: p.filter((x) => x.status === "em_execucao").length,
        obrasFin: p.filter((x) => x.status === "finalizado").length,
        totalAprovado: b.filter((x) => x.status === "aprovado").reduce((s, x) => s + Number(x.grand_total || 0), 0),
        totalPendente: b.filter((x) => x.status === "enviado" || x.status === "visualizado" || x.status === "rascunho").reduce((s, x) => s + Number(x.grand_total || 0), 0),
        recentProjects: recentProjects.data ?? [],
        recentBudgets: recentBudgets.data ?? [],
      };
    },
  });

  const s = stats.data;

  const statusData = [
    { name: "Rascunho", value: s?.orcElab ?? 0, color: "oklch(0.65 0.05 250)" },
    { name: "Enviado", value: s?.orcEnv ?? 0, color: "oklch(0.55 0.14 258)" },
    { name: "Aprovado", value: s?.orcApr ?? 0, color: "oklch(0.62 0.16 150)" },
    { name: "Recusado", value: s?.orcRec ?? 0, color: "oklch(0.58 0.22 27)" },
  ];

  const financialData = [
    { name: "Pendente / Em Aberto", amount: s?.totalPendente ?? 0, fill: "oklch(0.55 0.14 258)" },
    { name: "Aprovado / Vendas", amount: s?.totalAprovado ?? 0, fill: "oklch(0.62 0.16 150)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="h-6 w-6 fill-accent text-accent" /> Painel
          </h1>
          <p className="text-sm text-muted-foreground">Bem-vindo de volta. Visão geral do seu trabalho e métricas.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button asChild variant="default" className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-md">
            <Link to="/field-mode"><Smartphone className="h-4 w-4" />Modo Campo</Link>
          </Button>
          <Button asChild><Link to="/projects"><Plus className="h-4 w-4" />Novo projeto</Link></Button>
          <Button asChild variant="outline"><Link to="/clients"><Plus className="h-4 w-4" />Novo cliente</Link></Button>
        </div>
      </div>

      {/* Banner de Lançamento Rápido Modo Campo */}
      <Card className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl border-none shadow-xl overflow-hidden relative">
        <CardContent className="p-5 flex items-center justify-between flex-wrap gap-4 relative z-10">
          <div className="space-y-1 max-w-lg">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-black text-[10px] uppercase px-2 py-0.5 rounded-full">
                Novo Recurso
              </span>
              <span className="text-xs font-bold text-sky-300">Otimizado para Celular & Visita em Obra</span>
            </div>
            <h2 className="text-xl font-black text-white">📱 Modo Campo: Levantamento & Orçamento na Visita</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Realize levantamentos por toque, tire fotos da obra, faça checklist e entregue orçamentos em minutos diretamente pelo celular.
            </p>
          </div>

          <Button asChild className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black h-11 px-6 rounded-xl shadow-lg cursor-pointer">
            <Link to="/field-mode">
              <Zap className="h-4 w-4 fill-slate-950 mr-1" /> ABRIR MODO CAMPO
            </Link>
          </Button>
        </CardContent>
      </Card>

      <SalesGoalWidget currentSales={s?.totalAprovado ?? 0} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link to="/projects">
          <StatCard icon={FolderKanban} label="Projetos ativos" value={s?.totalProjects ?? 0} />
        </Link>
        <Link to="/clients">
          <StatCard icon={Users} label="Clientes" value={s?.totalClients ?? 0} />
        </Link>
        <Link to="/budgets">
          <StatCard icon={FileText} label="Orçamentos enviados" value={s?.orcEnv ?? 0} />
        </Link>
        <Link to="/budgets">
          <StatCard icon={CheckCircle2} label="Aprovados" value={s?.orcApr ?? 0} accent />
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link to="/projects">
          <MiniStat label="Em levantamento" value={s?.levantamento ?? 0} />
        </Link>
        <Link to="/budgets">
          <MiniStat label="Orç. em elaboração" value={s?.orcElab ?? 0} />
        </Link>
        <Link to="/budgets">
          <MiniStat label="Propostas em aberto" value={brl(s?.totalPendente ?? 0)} isText />
        </Link>
        <Link to="/budgets">
          <MiniStat label="Total Aprovado / Vendas" value={brl(s?.totalAprovado ?? 0)} isText />
        </Link>
      </div>

      <DashboardCharts statusData={statusData} financialData={financialData} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Projetos recentes</CardTitle></CardHeader>
          <CardContent>
            {s?.recentProjects.length === 0 && <p className="text-sm text-muted-foreground">Nenhum projeto ainda.</p>}
            <ul className="divide-y">
              {s?.recentProjects.map((p: any) => (
                <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link to="/projects/$id" params={{ id: p.id }} className="font-medium hover:underline block truncate">{p.name}</Link>
                    <div className="text-xs text-muted-foreground truncate">{p.clients?.name ?? "sem cliente"} · {dateBR(p.created_at)}</div>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-secondary">{p.status}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Orçamentos recentes</CardTitle></CardHeader>
          <CardContent>
            {s?.recentBudgets.length === 0 && <p className="text-sm text-muted-foreground">Nenhum orçamento ainda.</p>}
            <ul className="divide-y">
              {s?.recentBudgets.map((b: any) => (
                <li key={b.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link to="/budgets/$id" params={{ id: b.id }} className="font-medium hover:underline block truncate">{b.title}</Link>
                    <div className="text-xs text-muted-foreground">{dateBR(b.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">{brl(b.grand_total)}</div>
                    <div className="text-xs text-muted-foreground">{b.status}</div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Package className="h-4 w-4" />Ferramentas & Ações rápidas</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm"><Link to="/field-mode"><Smartphone className="h-4 w-4 text-primary" />Modo Campo Mobile</Link></Button>
          <Button asChild variant="secondary" size="sm"><Link to="/calculator"><Calculator className="h-4 w-4 text-primary" />Calculadora NBR 5410 <ArrowUpRight className="h-3 w-3" /></Link></Button>
          <Button asChild variant="outline" size="sm"><Link to="/materials"><Package className="h-4 w-4" />Materiais</Link></Button>
          <Button asChild variant="outline" size="sm"><Link to="/services"><Wrench className="h-4 w-4" />Serviços</Link></Button>
          <Button asChild variant="outline" size="sm"><Link to="/compositions">Regras de composição</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: number | string; accent?: boolean }) {
  return (
    <Card className={`hover:border-primary transition cursor-pointer ${accent ? "border-accent bg-accent/10" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div className="mt-1 text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value, isText }: { label: string; value: any; isText?: boolean }) {
  return (
    <Card className="hover:border-primary transition cursor-pointer">
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={isText ? "mt-1 text-lg font-semibold text-primary" : "mt-1 text-2xl font-bold"}>{value}</div>
      </CardContent>
    </Card>
  );
}
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, FileText, HardHat } from "lucide-react";
import { brl } from "@/lib/format";
import { useWorkHubCentral } from "@/hooks/useWorkHubCentral";
import { CentralBudgetsPanel } from "@/components/work-hub/CentralBudgetsPanel";
import { CentralProjectsPanel } from "@/components/work-hub/CentralProjectsPanel";
import { QuickBudgetDialog } from "@/components/work-hub/QuickBudgetDialog";
import { ClientHistoryDialog } from "@/components/work-hub/ClientHistoryDialog";
import type { ClientHistory } from "@/lib/work-hub-central";

export const Route = createFileRoute("/_authenticated/work-hub/")({
  head: () => ({
    meta: [
      { title: "Central da Obra — Orçamentos e Obras" },
      {
        name: "description",
        content: "Painel único do ciclo completo: cliente, orçamento, aprovação, obra, execução, financeiro e finalização.",
      },
      { property: "og:title", content: "Central da Obra — Orçamentos e Obras" },
      { property: "og:description", content: "Gerencie orçamentos e obras do início ao fim em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CentralPage,
});

function CentralPage() {
  const navigate = useNavigate();
  const hub = useWorkHubCentral();
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [history, setHistory] = useState<ClientHistory | null>(null);

  const openHistory = (clientId: string, clientName: string) => setHistory(hub.clientHistory(clientId, clientName));

  const handleConvert = (budgetId: string) => {
    const budget = hub.budgets.find((b) => b.id === budgetId);
    if (budget?.project_id) {
      navigate({ to: "/work-hub/$id", params: { id: budget.project_id }, search: { kind: "project" as const } });
      return;
    }
    hub.convert.mutate(budgetId, {
      onSuccess: (res) => navigate({ to: "/work-hub/$id", params: { id: res.projectId }, search: { kind: "project" as const } }),
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-4 space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-black">Central da Obra</h1>
        <p className="text-xs text-muted-foreground">
          Cliente → Orçamento → Aprovação → Obra → Execução → Financeiro → Finalização
        </p>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Kpi label="Orçamentos" value={String(hub.summary.budgetsCount)} hint={`${hub.summary.waiting} aguardando`} />
        <Kpi label="Obras" value={String(hub.summary.projectsCount)} hint={`${hub.summary.approvedCount} aprovados`} />
        <Kpi label="Previsto" value={brl(hub.summary.contracted)} />
        <Kpi label="Saldo a receber" value={brl(hub.summary.pending)} hint={`${brl(hub.summary.received)} recebido`} />
      </div>

      {hub.isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <Tabs defaultValue="budgets">
          <TabsList className="w-full">
            <TabsTrigger value="budgets" className="flex-1 gap-1.5"><FileText className="h-4 w-4" /> Orçamentos</TabsTrigger>
            <TabsTrigger value="projects" className="flex-1 gap-1.5"><HardHat className="h-4 w-4" /> Projetos / Obras</TabsTrigger>
          </TabsList>

          <TabsContent value="budgets" className="mt-3">
            <CentralBudgetsPanel
              budgets={hub.budgets}
              onNewBudget={() => setBudgetOpen(true)}
              onConvert={handleConvert}
              converting={hub.convert.isPending}
              onOpenHistory={openHistory}
            />
          </TabsContent>

          <TabsContent value="projects" className="mt-3">
            <CentralProjectsPanel
              projects={hub.projects}
              budgets={hub.budgets}
              payments={hub.payments}
              onOpenHistory={openHistory}
            />
          </TabsContent>
        </Tabs>
      )}

      <QuickBudgetDialog open={budgetOpen} onOpenChange={setBudgetOpen} clients={hub.clients} onCreated={hub.invalidate} />
      <ClientHistoryDialog history={history} onClose={() => setHistory(null)} />
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-3">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="text-base font-black tabular-nums">{value}</p>
        {hint && <p className="text-[10px] text-muted-foreground truncate">{hint}</p>}
      </CardContent>
    </Card>
  );
}

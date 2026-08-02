import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase as supabaseClient } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { brl, dateTimeBR } from "@/lib/format";
import { useWorkHub, type HubScopeKind } from "@/hooks/useWorkHub";
import { useWorkTimer } from "@/hooks/useWorkTimer";
import { buildHubTimeline, computeFinance, computeProgress } from "@/lib/work-hub";
import { WorkHubHeader } from "@/components/work-hub/WorkHubHeader";
import { WorkItemsTab } from "@/components/work-hub/WorkItemsTab";
import { OccurrencesTab } from "@/components/work-hub/OccurrencesTab";
import { FinancialTab } from "@/components/work-hub/FinancialTab";
import { TimelineTab } from "@/components/work-hub/TimelineTab";
import { ChecklistTab } from "@/components/work-hub/ChecklistTab";
import { DocumentsTab } from "@/components/work-hub/DocumentsTab";
import { WorkTimerPanel } from "@/components/schedule/WorkTimerPanel";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { ScheduleWorkDialog } from "@/components/schedule/ScheduleWorkDialog";
import { CloseWorkWizard } from "@/components/work-hub/CloseWorkWizard";
import { findClosurePayment } from "@/lib/work-hub";
import { Flag } from "lucide-react";

const supabase = supabaseClient as any;

export const Route = createFileRoute("/_authenticated/work-hub/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    kind: (["os", "project", "work"].includes(String(search.kind)) ? String(search.kind) : "project") as HubScopeKind,
  }),
  head: () => ({
    meta: [
      { title: "Central da Obra — Acompanhamento da execução" },
      { name: "description", content: "Painel único com ordem de serviço, cronômetro, fotos, materiais, serviços, financeiro e documentos da obra." },
      { property: "og:title", content: "Central da Obra" },
      { property: "og:description", content: "Acompanhe a execução da obra em uma única tela." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkHubPage,
  errorComponent: ({ error }) => <div className="p-6 text-destructive" role="alert">{error.message}</div>,
  notFoundComponent: () => <div className="p-6">Obra não encontrada.</div>,
});

function WorkHubPage() {
  const { id } = Route.useParams();
  const { kind } = Route.useSearch();
  const navigate = useNavigate();
  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: async () => (await supabaseClient.from("profiles").select("*").maybeSingle()).data,
  });
  const hub = useWorkHub(kind, id);
  const [notes, setNotes] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  const { summary: timer } = useWorkTimer(hub.work?.id);

  const { data: profile } = useQuery({
    queryKey: ["profile-hub"],
    queryFn: async () => (await supabaseClient.from("profiles").select("*").maybeSingle()).data,
  });

  const progress = useMemo(
    () =>
      computeProgress({
        checklist: hub.order?.execution_checklist,
        services: hub.services.map((s) => ({ id: s.id, description: s.description })),
        completedServiceIds: hub.completedServiceIds,
        status: hub.work?.status ?? hub.order?.status,
      }),
    [hub.order, hub.services, hub.completedServiceIds, hub.work]
  );

  const finance = useMemo(
    () => computeFinance(Number(hub.budget?.grand_total ?? 0), hub.payments),
    [hub.budget, hub.payments]
  );

  const timeline = useMemo(
    () =>
      buildHubTimeline({
        timerEvents: hub.timerEvents as any,
        osEvents: hub.osEvents as any,
        occurrences: hub.occurrences as any,
        payments: hub.payments as any,
        photos: hub.photos as any,
      }),
    [hub.timerEvents, hub.osEvents, hub.occurrences, hub.payments, hub.photos]
  );

  const docCtx: any = {
    profile,
    client: hub.client,
    project: hub.project,
    order: hub.order,
    work: hub.work,
    budget: hub.budget,
    materials: hub.materials,
    services: hub.services,
    occurrences: hub.occurrences,
    payments: hub.payments,
    photos: hub.photos,
    finance,
    progress,
    timeSummary: timer ? { netMs: timer.netMs, pausedMs: timer.pausedMs, totalMs: timer.totalMs } : null,
  };

  if (hub.isLoading) {
    return (
      <div className="flex items-center justify-center p-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> <span className="ml-2">Carregando a Central da Obra…</span>
      </div>
    );
  }

  const observations = notes ?? hub.order?.technical_notes ?? "";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
      <WorkHubHeader
        client={hub.client}
        project={hub.project}
        order={hub.order}
        work={hub.work}
        progress={progress}
        timer={timer}
      />

      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={() => setCloseOpen(true)}>
          <Flag className="h-4 w-4" /> Finalizar Obra
        </Button>
      </div>

      {closeOpen && (
      <CloseWorkWizard
        open={closeOpen}
        onOpenChange={setCloseOpen}
        services={hub.services}
        materials={hub.materials}
        completedServiceIds={hub.completedServiceIds}
        checklist={hub.order?.execution_checklist}
        order={hub.order}
        work={hub.work}
        project={hub.project}
        client={hub.client}
        profile={profile}
        photos={hub.photos}
        finance={finance}
        closurePayment={findClosurePayment(hub.payments as any[])}
        saving={hub.finalizeWork.isPending}
        onSaveItem={(v) => hub.saveItem.mutate(v)}
        onDeleteItem={(v) => hub.deleteItem.mutate(v)}
        onFinalize={(payload) => hub.finalizeWork.mutateAsync(payload)}
        buildDocCtx={(ids) => ({
          ...docCtx,
          photos: ids.length ? hub.photos.filter((p: any) => ids.includes(p.id)) : hub.photos,
        })}
      />
      )}

      <Tabs defaultValue="resumo">
        <div className="-mx-1 overflow-x-auto pb-1">
          <TabsList className="w-max">
            <TabsTrigger value="resumo">🏠 Resumo</TabsTrigger>
            <TabsTrigger value="os">📋 OS</TabsTrigger>
            <TabsTrigger value="agenda">📅 Agenda</TabsTrigger>
            <TabsTrigger value="cronometro">⏱ Cronômetro</TabsTrigger>
            <TabsTrigger value="fotos">📷 Fotos</TabsTrigger>
            <TabsTrigger value="checklist">✅ Checklist</TabsTrigger>
            <TabsTrigger value="materiais">📦 Materiais</TabsTrigger>
            <TabsTrigger value="servicos">🔧 Serviços</TabsTrigger>
            <TabsTrigger value="ocorrencias">📝 Ocorrências</TabsTrigger>
            <TabsTrigger value="observacoes">💬 Observações</TabsTrigger>
            <TabsTrigger value="timeline">📍 Histórico</TabsTrigger>
            <TabsTrigger value="financeiro">💰 Financeiro</TabsTrigger>
            <TabsTrigger value="garantia">🛡 Garantia</TabsTrigger>
            <TabsTrigger value="documentos">📄 Documentos</TabsTrigger>

          </TabsList>
        </div>

        <TabsContent value="resumo" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resumo da obra</CardTitle>
              <CardDescription>Situação atual e próximos passos.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Stat label="Conclusão" value={`${progress.percent}%`} />
              <Stat label="Próxima atividade" value={progress.nextActivity ?? "Tudo concluído"} />
              <Stat label="Checklist" value={`${progress.checklistDone}/${progress.checklistTotal}`} />
              <Stat label="Materiais" value={`${hub.materials.length} itens`} />
              <Stat label="Serviços" value={`${progress.servicesDone}/${progress.servicesTotal} concluídos`} />
              <Stat label="Última atualização" value={timeline[0] ? dateTimeBR(timeline[0].at) : "—"} />
              <Stat label="Valor do orçamento" value={brl(finance.contracted)} />
              <Stat label="Valor recebido" value={brl(finance.received)} />
              <Stat label="Saldo pendente" value={brl(finance.pending)} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="os" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">📋 Ordem de Serviço</CardTitle>
              <CardDescription>
                {hub.order ? `OS ${hub.order.os_number}` : "Nenhuma OS gerada para esta obra."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {hub.order ? (
                <>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Stat label="Status" value={hub.order.status} />
                    <Stat label="Emitida em" value={dateTimeBR(hub.order.issued_at)} />
                    <Stat label="Responsável técnico" value={hub.order.technical_manager || "—"} />
                    <Stat label="Eletricista" value={hub.order.electrician || "—"} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{hub.services.length} serviços</Badge>
                    <Badge variant="outline">{hub.materials.length} materiais</Badge>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => navigate({ to: "/service-orders/$id", params: { id: hub.order.id } })}
                  >
                    Abrir Ordem de Serviço completa
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Gere a OS a partir de um orçamento aprovado para habilitar checklist, assinaturas e relatórios.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agenda" className="mt-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-base">📅 Agenda</CardTitle>
                <CardDescription>Agendamento e responsável pela execução.</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => setScheduleOpen(true)}>
                {hub.work ? "Editar agendamento" : "Agendar obra"}
              </Button>
              <ScheduleWorkDialog
                open={scheduleOpen}
                onOpenChange={setScheduleOpen}
                work={hub.work ?? undefined}
                prefill={{
                  title: hub.project?.name ?? hub.budget?.title ?? "Obra",
                  project_id: hub.project?.id ?? null,
                  budget_id: hub.budget?.id ?? null,
                  client_id: hub.client?.id ?? null,
                  address: hub.project?.address ?? hub.client?.address ?? null,
                }}
              />

            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              {hub.work ? (
                <>
                  <Stat label="Data" value={hub.work.scheduled_date} />
                  <Stat
                    label="Horário"
                    value={hub.work.start_time ? `${String(hub.work.start_time).slice(0, 5)} – ${String(hub.work.end_time ?? "").slice(0, 5)}` : "—"}
                  />
                  <Stat label="Status" value={hub.work.status} />
                  <Stat label="Responsável" value={hub.work.assignee || "—"} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Esta obra ainda não foi agendada.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cronometro" className="mt-4">
          {hub.work ? (
            <WorkTimerPanel workId={hub.work.id} plannedMinutes={hub.work.planned_minutes} />
          ) : (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                Agende a obra para liberar o cronômetro de execução.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="fotos" className="mt-4">
          <WorkPhotosSection
            projectId={hub.project?.id}
            clientId={hub.client?.id}
            budgetId={hub.budget?.id}
            showAll
            allowUpload
            allowPdfSelection
            defaultCategory="durante"
            title="Fotos da obra"
            description="Registros de antes, durante e depois da execução."
            onPhotoUploaded={() => hub.invalidateAll()}
          />
        </TabsContent>

        <TabsContent value="checklist" className="mt-4">
          <ChecklistTab
            checklist={hub.order?.execution_checklist}
            disabled={!hub.order}
            onChange={(items) => hub.patchOrder.mutate({ execution_checklist: items })}
          />
        </TabsContent>

        <TabsContent value="materiais" className="mt-4">
          <WorkItemsTab
            kind="material"
            items={hub.materials}
            disabled={!hub.budget}
            onSave={(v) => hub.saveItem.mutate(v)}
            onDelete={(v) => hub.deleteItem.mutate(v)}
          />
        </TabsContent>

        <TabsContent value="servicos" className="mt-4">
          <WorkItemsTab
            kind="servico"
            items={hub.services}
            disabled={!hub.budget}
            completedIds={hub.completedServiceIds}
            onToggleDone={(sid) => hub.toggleServiceDone.mutate(sid)}
            onSave={(v) => hub.saveItem.mutate(v)}
            onDelete={(v) => hub.deleteItem.mutate(v)}
          />
        </TabsContent>

        <TabsContent value="ocorrencias" className="mt-4">
          <OccurrencesTab
            occurrences={hub.occurrences}
            defaultResponsible={hub.work?.assignee ?? hub.order?.electrician ?? profile?.full_name}
            onSave={(v) => hub.saveOccurrence.mutate(v)}
            onDelete={(oid) => hub.deleteOccurrence.mutate(oid)}
          />
        </TabsContent>

        <TabsContent value="observacoes" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">💬 Observações técnicas</CardTitle>
              <CardDescription>Anotações que entram no relatório final e na OS.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={8}
                value={observations}
                disabled={!hub.order}
                placeholder={hub.order ? "Escreva as observações da obra…" : "Gere a Ordem de Serviço para registrar observações."}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                disabled={!hub.order || notes === null}
                onClick={() => hub.patchOrder.mutate({ technical_notes: notes })}
              >
                Salvar observações
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          <TimelineTab entries={timeline} />
        </TabsContent>

        <TabsContent value="financeiro" className="mt-4">
          <FinancialTab
            finance={finance}
        closurePayment={findClosurePayment(hub.payments as any[])}
            payments={hub.payments}
            paymentMethod={hub.order?.payment_method}
            onSave={(v) => hub.savePayment.mutate(v)}
            onDelete={(pid) => hub.deletePayment.mutate(pid)}
            onChangeMethod={hub.order ? (m) => hub.patchOrder.mutate({ payment_method: m }) : undefined}
            reportContext={{ profile: profileQuery.data, client: hub.client, project: hub.project, budget: hub.budget }}
            scope={{
              projectId: hub.project?.id ?? null,
              clientId: hub.client?.id ?? null,
              budgetId: hub.budget?.id ?? null,
              workId: hub.work?.id ?? null,
              orderId: hub.order?.id ?? null,
            }}
            materialCost={Number(hub.budget?.materials_total ?? 0)}
          />

        </TabsContent>

        <TabsContent value="garantia" className="mt-4">
          <DocumentsTab
            ctx={docCtx as any}
            section="warranty"
            onSaveWarranty={hub.order ? (v) => hub.patchOrder.mutate(v) : undefined}
          />
          {!hub.order && (
            <Card className="mt-3">
              <CardContent className="p-6 text-sm text-muted-foreground">
                Gere uma Ordem de Serviço para definir prazo e condições de garantia desta obra.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="documentos" className="mt-4">
          <DocumentsTab
            ctx={docCtx as any}
            section="docs"
            onSaveWarranty={hub.order ? (v) => hub.patchOrder.mutate(v) : undefined}
          />
        </TabsContent>

      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ClipboardList, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useServiceOrder,
  useServiceOrderItems,
  useServiceOrderSurvey,
  logOSEvent,
} from "@/hooks/useServiceOrders";
import {
  CHECK_STATES,
  OS_PRIORITIES,
  OS_STATUS,
  checkStateMeta,
  osEventMeta,
  osStatusMeta,
  parseChecklist,
  type OSChecklistItem,
} from "@/lib/service-order";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { WorkTimerPanel } from "@/components/schedule/WorkTimerPanel";
import { ServiceOrderExportDialog } from "@/components/service-order/ServiceOrderExportDialog";
import { ServiceOrderSignatureCard } from "@/components/service-order/ServiceOrderSignatureCard";

export const Route = createFileRoute("/_authenticated/service-orders/$id")({
  head: () => ({
    meta: [
      { title: "Ordem de Serviço — Ajuda Eletricista Pro" },
      {
        name: "description",
        content:
          "Detalhes da ordem de serviço: dados do cliente, levantamento, materiais, checklist de execução, fotos e assinaturas.",
      },
      { property: "og:title", content: "Ordem de Serviço — Ajuda Eletricista Pro" },
      {
        property: "og:description",
        content: "Execução da obra com checklist, cronômetro, fotos, histórico e assinatura digital.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ServiceOrderDetailPage,
});

function ServiceOrderDetailPage() {
  const { id } = useParams({ from: "/_authenticated/service-orders/$id" });
  const { order, isLoading, events, patch, refetchEvents } = useServiceOrder(id);
  const { data: items = [] } = useServiceOrderItems(order?.budget_id);
  const { rooms, points } = useServiceOrderSurvey(order?.project_id);

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando ordem de serviço...</p>;
  if (!order)
    return (
      <div className="space-y-3 p-6">
        <p className="font-medium">Ordem de serviço não encontrada.</p>
        <Button asChild variant="outline">
          <Link to="/service-orders">Voltar para a lista</Link>
        </Button>
      </div>
    );

  const st = osStatusMeta(order.status);
  const materials = items.filter((i) => i.item_kind === "material");
  const services = items.filter((i) => i.item_kind !== "material");
  const locked = !!order.client_signature_data && !!order.worker_signature_data;

  const savePatch = async (values: Record<string, unknown>, message?: string) => {
    await patch.mutateAsync(values);
    if (message) {
      await logOSEvent(order.id, "note", message);
      refetchEvents();
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link to="/service-orders">
              <ArrowLeft className="mr-1 h-4 w-4" /> Ordens de Serviço
            </Link>
          </Button>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
            <ClipboardList className="h-6 w-6 text-primary" />
            <span className="font-mono">{order.os_number}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.badge}`}>
              {st.icon} {st.label}
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Emitida em {dateBR(order.issued_at)} • {order.client?.name ?? "Sem cliente"} •{" "}
            {order.project?.name ?? order.budget?.title ?? "Obra"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={order.status}
            onValueChange={async (v) => {
              await patch.mutateAsync({ status: v });
              await logOSEvent(order.id, "status", `Status alterado para ${osStatusMeta(v).label}.`);
              refetchEvents();
            }}
          >
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {OS_STATUS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.icon} {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button asChild>
            <Link to="/work-hub/$id" params={{ id: order.id }} search={{ kind: "os" as const }}>
              🏗 Central da Obra
            </Link>
          </Button>
          <ServiceOrderExportDialog order={order} items={items} rooms={rooms} points={points} />
        </div>
      </div>

      <Tabs defaultValue="dados">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="dados">Dados</TabsTrigger>
          <TabsTrigger value="itens">Materiais e serviços</TabsTrigger>
          <TabsTrigger value="execucao">Execução</TabsTrigger>
          <TabsTrigger value="fotos">Fotos</TabsTrigger>
          <TabsTrigger value="assinaturas">Assinaturas</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        {/* ------------------------------- DADOS ------------------------------ */}
        <TabsContent value="dados" className="space-y-4 pt-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Cliente</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <Info label="Nome" value={order.client?.name} />
                <Info label="CPF/CNPJ" value={order.client?.document} />
                <Info label="Telefone" value={order.client?.phone || order.client?.whatsapp} />
                <Info label="E-mail" value={order.client?.email} />
                <Info
                  label="Endereço"
                  value={[order.client?.address, order.client?.city, order.client?.state].filter(Boolean).join(", ")}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Obra e orçamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <Info label="Projeto" value={order.project?.name} />
                <Info label="Orçamento" value={order.budget ? `${order.budget.title} (V${order.budget.version})` : null} />
                <Info label="Valor" value={order.budget ? brl(order.budget.grand_total) : null} />
                <Info label="Agendamento" value={order.work ? dateBR(order.work.scheduled_date) : null} />
                <Info label="Local" value={order.location} />
                {order.budget_id && (
                  <Button asChild variant="link" className="h-auto p-0">
                    <Link to="/budgets/$id" params={{ id: order.budget_id }}>
                      Abrir orçamento
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          <OrderFieldsCard order={order} onSave={savePatch} disabled={locked} />
        </TabsContent>

        {/* ------------------------------- ITENS ------------------------------ */}
        <TabsContent value="itens" className="space-y-4 pt-4">
          <SurveyCard rooms={rooms} points={points} />
          <ItemsCard title="Serviços" list={services} />
          <ItemsCard title="Materiais" list={materials} />
        </TabsContent>

        {/* ----------------------------- EXECUÇÃO ----------------------------- */}
        <TabsContent value="execucao" className="space-y-4 pt-4">
          {order.work_id ? (
            <WorkTimerPanel workId={order.work_id} />
          ) : (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                Esta OS ainda não tem obra agendada. Agende a obra pelo orçamento para liberar o cronômetro.
              </CardContent>
            </Card>
          )}
          <ChecklistCard order={order} onSave={savePatch} disabled={locked} />
        </TabsContent>

        {/* ------------------------------- FOTOS ------------------------------ */}
        <TabsContent value="fotos" className="pt-4">
          <WorkPhotosSection
            projectId={order.project_id ?? undefined}
            clientId={order.client_id ?? undefined}
            budgetId={order.budget_id ?? undefined}
            showAll
            allowUpload
            allowPdfSelection
            title="Fotos da ordem de serviço"
            description="Registros do antes, durante e depois vinculados a esta obra."
            defaultCategory="durante"
            onPhotoUploaded={async (caption) => {
              await logOSEvent(order.id, "photo", caption || "Foto adicionada à ordem de serviço.");
              refetchEvents();
            }}
          />
        </TabsContent>

        {/* ---------------------------- ASSINATURAS --------------------------- */}
        <TabsContent value="assinaturas" className="grid gap-4 pt-4 md:grid-cols-2">
          <ServiceOrderSignatureCard
            title="Assinatura do cliente"
            description="Confirma o recebimento e a conclusão dos serviços descritos nesta OS."
            name={order.client_signature_name}
            data={order.client_signature_data}
            signedAt={order.client_signed_at}
            defaultName={order.client?.name}
            onSign={async (name, signature) => {
              await patch.mutateAsync({
                client_signature_name: name,
                client_signature_data: signature,
                client_signed_at: new Date().toISOString(),
              });
              await logOSEvent(order.id, "signed_client", `${name} assinou a ordem de serviço.`);
              refetchEvents();
              toast.success("Assinatura do cliente registrada");
            }}
            onClear={async () => {
              await patch.mutateAsync({
                client_signature_name: null,
                client_signature_data: null,
                client_signed_at: null,
              });
            }}
          />
          <ServiceOrderSignatureCard
            title="Assinatura do responsável"
            description="Assinatura do eletricista ou responsável técnico pela execução."
            name={order.worker_signature_name}
            data={order.worker_signature_data}
            signedAt={order.worker_signed_at}
            defaultName={order.electrician || order.technical_manager}
            onSign={async (name, signature) => {
              await patch.mutateAsync({
                worker_signature_name: name,
                worker_signature_data: signature,
                worker_signed_at: new Date().toISOString(),
              });
              await logOSEvent(order.id, "signed_worker", `${name} assinou como responsável pela execução.`);
              refetchEvents();
              toast.success("Assinatura do responsável registrada");
            }}
            onClear={async () => {
              await patch.mutateAsync({
                worker_signature_name: null,
                worker_signature_data: null,
                worker_signed_at: null,
              });
            }}
          />
        </TabsContent>

        {/* ----------------------------- HISTÓRICO ---------------------------- */}
        <TabsContent value="historico" className="pt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Linha do tempo</CardTitle>
              <CardDescription>Todos os registros desta ordem de serviço em ordem cronológica.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum registro ainda.</p>
              ) : (
                events.map((e) => {
                  const meta = osEventMeta(e.event_type);
                  return (
                    <div key={e.id} className="flex gap-3 border-l-2 border-border pl-3">
                      <span className={`h-fit rounded-full px-2 py-0.5 text-xs font-semibold ${meta.className}`}>
                        {meta.icon}
                      </span>
                      <div className="text-sm">
                        <p className="font-medium">{meta.label}</p>
                        {e.description && <p className="text-muted-foreground">{e.description}</p>}
                        <p className="text-xs text-muted-foreground">{dateTimeBR(e.occurred_at)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------ subcomponents ----------------------------- */

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-2">
      <span className="min-w-28 font-medium text-muted-foreground">{label}</span>
      <span className="flex-1">{value || "—"}</span>
    </div>
  );
}

function OrderFieldsCard({
  order,
  onSave,
  disabled,
}: {
  order: any;
  onSave: (values: Record<string, unknown>, message?: string) => Promise<void>;
  disabled?: boolean;
}) {
  const [form, setForm] = useState({
    service_types: order.service_types ?? "",
    service_description: order.service_description ?? "",
    technical_manager: order.technical_manager ?? "",
    electrician: order.electrician ?? "",
    team: order.team ?? "",
    location: order.location ?? "",
    due_date: order.due_date ?? "",
    priority: order.priority ?? "media",
    technical_notes: order.technical_notes ?? "",
    occurrences: order.occurrences ?? "",
    pending_items: order.pending_items ?? "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Dados da execução</CardTitle>
        <CardDescription>Responsáveis, prazos e observações técnicas que entram no PDF da OS.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Tipo(s) de serviço" value={form.service_types} onChange={(v) => set("service_types", v)} />
          <Field label="Local da execução" value={form.location} onChange={(v) => set("location", v)} />
          <Field label="Responsável técnico" value={form.technical_manager} onChange={(v) => set("technical_manager", v)} />
          <Field label="Eletricista responsável" value={form.electrician} onChange={(v) => set("electrician", v)} />
          <Field label="Equipe" value={form.team} onChange={(v) => set("team", v)} />
          <div className="space-y-1.5">
            <Label>Prazo previsto</Label>
            <Input type="date" value={form.due_date ?? ""} onChange={(e) => set("due_date", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Prioridade</Label>
            <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OS_PRIORITIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <AreaField label="Descrição do serviço" value={form.service_description} onChange={(v) => set("service_description", v)} />
        <AreaField label="Observações técnicas" value={form.technical_notes} onChange={(v) => set("technical_notes", v)} />
        <AreaField label="Ocorrências durante a obra" value={form.occurrences} onChange={(v) => set("occurrences", v)} />
        <AreaField label="Pendências" value={form.pending_items} onChange={(v) => set("pending_items", v)} />
        <Button
          disabled={disabled}
          onClick={async () => {
            await onSave({ ...form, due_date: form.due_date || null }, "Dados da OS atualizados.");
            toast.success("Ordem de serviço atualizada");
          }}
        >
          <Save className="mr-2 h-4 w-4" /> Salvar alterações
        </Button>
      </CardContent>
    </Card>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function AreaField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Textarea rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function SurveyCard({ rooms, points }: { rooms: any[]; points: any[] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Levantamento</CardTitle>
        <CardDescription>Ambientes e pontos elétricos registrados no projeto.</CardDescription>
      </CardHeader>
      <CardContent>
        {rooms.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum ambiente cadastrado.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {rooms.map((r) => {
              const rp = points.filter((p) => p.room_id === r.id);
              return (
                <div key={r.id} className="rounded-md border p-3 text-sm">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.area ? `${r.area} m² • ` : ""}
                    {rp.reduce((s, p) => s + (Number(p.quantity) || 0), 0)} pontos
                  </p>
                  {rp.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground">
                      {rp.map((p) => (
                        <li key={p.id}>
                          {p.name || p.point_type} — {p.quantity}x
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ItemsCard({ title, list }: { title: string; list: any[] }) {
  const total = useMemo(() => list.reduce((s, i) => s + (Number(i.total) || 0), 0), [list]);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{list.length} item(ns) • total {brl(total)}</CardDescription>
      </CardHeader>
      <CardContent>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum item.</p>
        ) : (
          <div className="space-y-1 text-sm">
            {list.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 border-b py-1.5 last:border-0">
                <span className="min-w-0 flex-1 truncate">{i.description}</span>
                <span className="text-xs text-muted-foreground">
                  {i.quantity} {i.unit}
                </span>
                <span className="w-24 text-right font-medium">{brl(i.total)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ChecklistCard({
  order,
  onSave,
  disabled,
}: {
  order: any;
  onSave: (values: Record<string, unknown>, message?: string) => Promise<void>;
  disabled?: boolean;
}) {
  const [items, setItems] = useState<OSChecklistItem[]>(parseChecklist(order.execution_checklist));
  const [novo, setNovo] = useState("");

  const persist = async (next: OSChecklistItem[], message?: string) => {
    setItems(next);
    await onSave({ execution_checklist: next }, message);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Checklist de execução</CardTitle>
        <CardDescription>Marque cada etapa como executada, não executada ou não aplicável.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma etapa cadastrada.</p>}
        {items.map((item, idx) => (
          <div key={item.id} className="space-y-2 rounded-md border p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="flex-1 text-sm font-medium">{item.label}</p>
              <Button
                variant="ghost"
                size="icon"
                disabled={disabled}
                aria-label={`Remover ${item.label}`}
                onClick={() => persist(items.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CHECK_STATES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    persist(
                      items.map((it, i) => (i === idx ? { ...it, state: s.value } : it)),
                      `Checklist: ${item.label} → ${s.label}.`
                    )
                  }
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    item.state === s.value ? s.className : "bg-muted/50 text-muted-foreground"
                  }`}
                >
                  {s.icon} {s.label}
                </button>
              ))}
              <span className={`ml-auto rounded-full px-2 py-1 text-xs ${checkStateMeta(item.state).className}`}>
                {checkStateMeta(item.state).label}
              </span>
            </div>
            <Input
              placeholder="Observação da etapa"
              defaultValue={item.note ?? ""}
              disabled={disabled}
              onBlur={(e) =>
                persist(items.map((it, i) => (i === idx ? { ...it, note: e.target.value || null } : it)))
              }
            />
          </div>
        ))}

        <div className="flex gap-2">
          <Input
            placeholder="Nova etapa do checklist"
            value={novo}
            disabled={disabled}
            onChange={(e) => setNovo(e.target.value)}
          />
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => {
              const label = novo.trim();
              if (!label) return;
              persist(
                [...items, { id: `chk-${Date.now()}`, label, state: "pendente", note: null }],
                `Etapa adicionada ao checklist: ${label}.`
              );
              setNovo("");
            }}
          >
            <Plus className="mr-2 h-4 w-4" /> Adicionar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

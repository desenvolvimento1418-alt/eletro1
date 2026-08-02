import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Loader2, Plus, Trash2, ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR } from "@/lib/format";
import { CHECK_STATES, checkStateMeta, parseChecklist, type OSChecklistItem } from "@/lib/service-order";
import { PAYMENT_METHODS } from "@/lib/work-hub";
import { categoryMeta } from "@/lib/photo-categories";
import {
  SERVICE_RESULT_STATES,
  mergeFinalChecklist,
  serviceResultMeta,
  suggestedFinalChecklist,
  warrantyRange,
  buildConsolidatedHTML,
  type ServiceResult,
} from "@/lib/work-closure";
import { buildFinalReportHTML, buildPhotoReportHTML, buildWarrantyHTML, type HubDocContext } from "@/lib/work-hub-pdf";
import { buildServiceOrderHTML } from "@/lib/service-order-pdf";
import { generatePdfBatch, pdfFileNames } from "@/lib/pdf/pdf-service";
import { WorkPhotosSection } from "@/components/photos/WorkPhotosSection";
import { SignaturePad } from "@/components/budget/SignaturePad";
import type { HubItem, WorkClosurePayload } from "@/hooks/useWorkHub";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  services: HubItem[];
  materials: HubItem[];
  completedServiceIds: string[];
  checklist: unknown;
  order: any;
  work: any;
  project: any;
  client: any;
  profile: any;
  photos: any[];
  finance: { contracted: number; received: number; pending: number };
  /** Pagamento já criado por um encerramento anterior (será atualizado, nunca duplicado). */
  closurePayment?: { id: string; amount: number; method: string; notes?: string | null } | null;
  saving: boolean;
  onSaveItem: (v: Partial<HubItem> & { item_kind: string }) => void;
  onDeleteItem: (v: HubItem) => void;
  onFinalize: (payload: WorkClosurePayload) => Promise<void>;
  buildDocCtx: (photoIds: string[]) => HubDocContext;
};

const STEPS = [
  "Serviços",
  "Materiais",
  "Checklist",
  "Fotos",
  "Observações",
  "Assinaturas",
  "Pagamento",
  "Garantia",
];

/** Assistente de Encerramento da Obra — conferência padronizada em 8 etapas. */
export function CloseWorkWizard(props: Props) {
  const { open, onOpenChange } = props;
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);

  /* etapa 1 */
  const [results, setResults] = useState<Record<string, ServiceResult>>(() =>
    Object.fromEntries(
      props.services.map((s) => [
        s.id,
        { state: props.completedServiceIds.includes(s.id) ? "concluido" : "concluido", reason: "" } as ServiceResult,
      ])
    )
  );

  /* etapa 2 */
  const [newMat, setNewMat] = useState({ description: "", unit: "un", quantity: "1", unit_price: "0" });

  /* etapa 3 */
  const [checklist, setChecklist] = useState<OSChecklistItem[]>(() =>
    mergeFinalChecklist(
      parseChecklist(props.checklist),
      suggestedFinalChecklist(props.project?.service_type ?? props.work?.service_type)
    )
  );
  const [newStep, setNewStep] = useState("");

  /* etapa 4 */
  const [photoIds, setPhotoIds] = useState<string[]>(() => props.photos.map((p) => p.id));

  /* etapa 5 */
  const [notes, setNotes] = useState({
    technical: props.order?.technical_notes ?? "",
    recommendations: "",
    maintenance: "",
    pending: props.order?.pending_items ?? "",
  });

  /* etapa 6 */
  const [clientName, setClientName] = useState(props.client?.name ?? "");
  const [clientSig, setClientSig] = useState<string | null>(null);
  const [workerName, setWorkerName] = useState(
    props.work?.assignee ?? props.order?.electrician ?? props.profile?.full_name ?? ""
  );
  const [workerSig, setWorkerSig] = useState<string | null>(null);

  /* etapa 7 */
  const [payAmount, setPayAmount] = useState(
    props.closurePayment ? String(props.closurePayment.amount ?? "") : ""
  );
  const [payMethod, setPayMethod] = useState<string>(
    props.closurePayment?.method ?? props.order?.payment_method ?? "pix"
  );

  /* etapa 8 */
  const [months, setMonths] = useState(String(props.order?.warranty_months ?? 12));
  const [terms, setTerms] = useState(props.order?.warranty_terms ?? "");

  const warranty = useMemo(() => warrantyRange(Number(months) || 0), [months]);
  const alreadyClosed = !!props.closurePayment;
  // Ao reeditar, o recebimento do encerramento é atualizado: só a diferença altera o pendente.
  const closureDelta =
    (Number(payAmount.replace(",", ".")) || 0) - (Number(props.closurePayment?.amount) || 0);
  const pendingAfter = Math.max(0, props.finance.pending - closureDelta);

  const setResult = (id: string, patch: Partial<ServiceResult>) =>
    setResults((r) => ({ ...r, [id]: { ...(r[id] ?? { state: "concluido", reason: "" }), ...patch } }));

  const step1Invalid = props.services.some((s) => {
    const r = results[s.id];
    return r && r.state !== "concluido" && r.reason.trim().length < 3;
  });

  const canAdvance = () => {
    if (step === 0 && step1Invalid) return false;
    if (step === 5 && (!clientSig || clientName.trim().length < 3)) return false;
    return true;
  };

  const next = () => {
    if (!canAdvance()) {
      toast.error(
        step === 0
          ? "Informe a justificativa dos serviços não concluídos."
          : "Assinatura e nome do cliente são obrigatórios."
      );
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const exportAll = async (ctx: HubDocContext) => {
    const clientName = props.client?.name || props.project?.name || "obra";
    const docs: [string, string, string][] = [
      [buildFinalReportHTML(ctx), pdfFileNames.report("Obra_Final", clientName), "Relatório Final"],
      [buildPhotoReportHTML(ctx), pdfFileNames.report("Fotografico", clientName), "Relatório Fotográfico"],
      [buildWarrantyHTML(ctx), pdfFileNames.warranty(clientName), "Termo de Garantia"],
      [buildConsolidatedHTML(ctx), pdfFileNames.report("Dossie_Obra", clientName), "Dossiê da Obra"],
    ];
    if (props.order) {
      docs.splice(3, 0, [
        buildServiceOrderHTML({
          order: { ...props.order, status: "concluida", client: props.client, work: props.work } as any,
          profile: props.profile,
          items: [...props.services, ...props.materials] as any,
          rooms: [],
          points: [],
          photos: ctx.photos as any,
        }),
        pdfFileNames.serviceOrder(props.order?.os_number, clientName),
        "Ordem de Serviço Finalizada",
      ]);
    }
    await generatePdfBatch(docs.map(([html, fileName, title]) => ({ html, fileName, title })));
  };

  const finish = async () => {
    if (step1Invalid) {
      setStep(0);
      toast.error("Justifique os serviços não concluídos.");
      return;
    }
    if (!clientSig || clientName.trim().length < 3) {
      setStep(5);
      toast.error("A assinatura do cliente é obrigatória.");
      return;
    }
    setBusy(true);
    try {
      const amount = Number(payAmount.replace(",", ".")) || 0;
      await props.onFinalize({
        serviceResults: results,
        checklist,
        notes,
        signatures: { clientName, clientData: clientSig, workerName, workerData: workerSig },
        payment: amount > 0 ? { amount, method: payMethod, notes: props.closurePayment?.notes ?? undefined } : { amount: 0, method: payMethod },
        warranty: { months: Number(months) || 0, terms },
      });
      await exportAll(props.buildDocCtx(photoIds));
      onOpenChange(false);
      setStep(0);
    } catch (e) {
      toast.error((e as Error).message || "Não foi possível encerrar a obra.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>🏁 Encerramento da Obra</DialogTitle>
          <DialogDescription>
            Etapa {step + 1} de {STEPS.length} — {STEPS[step]}
          </DialogDescription>
        </DialogHeader>

        <Progress value={((step + 1) / STEPS.length) * 100} className="h-2" />
        <div className="-mx-1 flex flex-wrap gap-1 px-1 text-xs">
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(i)}
              className={`rounded-full border px-2 py-0.5 ${i === step ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}
            >
              {i + 1}. {s}
            </button>
          ))}
        </div>

        <div className="space-y-4 py-2">
          {/* ETAPA 1 — SERVIÇOS */}
          {step === 0 && (
            <div className="space-y-3">
              {props.services.length === 0 && (
                <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  Nenhum serviço vinculado ao orçamento desta obra.
                </p>
              )}
              {props.services.map((s) => {
                const r = results[s.id] ?? { state: "concluido", reason: "" };
                return (
                  <div key={s.id} className="space-y-2 rounded-md border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{s.description}</p>
                      <Badge className={serviceResultMeta(r.state).className}>
                        {serviceResultMeta(r.state).icon} {serviceResultMeta(r.state).label}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SERVICE_RESULT_STATES.map((st) => (
                        <Button
                          key={st.value}
                          size="sm"
                          variant={r.state === st.value ? "default" : "outline"}
                          onClick={() => setResult(s.id, { state: st.value })}
                        >
                          {st.icon} {st.label}
                        </Button>
                      ))}
                    </div>
                    {r.state !== "concluido" && (
                      <Textarea
                        rows={2}
                        placeholder="Justificativa obrigatória (motivo, pendência, prazo)…"
                        value={r.reason}
                        onChange={(e) => setResult(s.id, { reason: e.target.value })}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ETAPA 2 — MATERIAIS */}
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Ajuste as quantidades realmente aplicadas. O orçamento e os relatórios são atualizados automaticamente.
              </p>
              {props.materials.map((m) => (
                <div key={m.id} className="grid grid-cols-12 items-end gap-2 rounded-md border p-3">
                  <div className="col-span-12 sm:col-span-5">
                    <Label className="text-xs">Material</Label>
                    <Input defaultValue={m.description} onBlur={(e) => props.onSaveItem({ ...m, description: e.target.value })} />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Label className="text-xs">Qtd.</Label>
                    <Input
                      type="number"
                      step="0.01"
                      defaultValue={m.quantity}
                      onBlur={(e) => props.onSaveItem({ ...m, quantity: Number(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Label className="text-xs">Un.</Label>
                    <Input defaultValue={m.unit} onBlur={(e) => props.onSaveItem({ ...m, unit: e.target.value })} />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <Label className="text-xs">Preço</Label>
                    <Input
                      type="number"
                      step="0.01"
                      defaultValue={m.unit_price}
                      onBlur={(e) => props.onSaveItem({ ...m, unit_price: Number(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button size="icon" variant="ghost" onClick={() => props.onDeleteItem(m)} aria-label="Remover material">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}

              <Separator />
              <div className="grid grid-cols-12 items-end gap-2">
                <div className="col-span-12 sm:col-span-5">
                  <Label className="text-xs">Material extra</Label>
                  <Input value={newMat.description} onChange={(e) => setNewMat({ ...newMat, description: e.target.value })} />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Label className="text-xs">Qtd.</Label>
                  <Input value={newMat.quantity} onChange={(e) => setNewMat({ ...newMat, quantity: e.target.value })} />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Label className="text-xs">Un.</Label>
                  <Input value={newMat.unit} onChange={(e) => setNewMat({ ...newMat, unit: e.target.value })} />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Label className="text-xs">Preço</Label>
                  <Input value={newMat.unit_price} onChange={(e) => setNewMat({ ...newMat, unit_price: e.target.value })} />
                </div>
                <Button
                  className="col-span-12 sm:col-span-1"
                  size="icon"
                  onClick={() => {
                    if (newMat.description.trim().length < 2) return toast.error("Informe o material.");
                    props.onSaveItem({
                      item_kind: "material",
                      description: newMat.description,
                      unit: newMat.unit,
                      quantity: Number(newMat.quantity.replace(",", ".")) || 0,
                      unit_price: Number(newMat.unit_price.replace(",", ".")) || 0,
                    });
                    setNewMat({ description: "", unit: "un", quantity: "1", unit_price: "0" });
                  }}
                  aria-label="Adicionar material"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ETAPA 3 — CHECKLIST */}
          {step === 2 && (
            <div className="space-y-2">
              {checklist.map((item) => (
                <div key={item.id} className="space-y-2 rounded-md border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{item.label}</p>
                    <div className="flex items-center gap-2">
                      <Badge className={checkStateMeta(item.state).className}>{checkStateMeta(item.state).label}</Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Remover etapa"
                        onClick={() => setChecklist((c) => c.filter((x) => x.id !== item.id))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CHECK_STATES.map((st) => (
                      <Button
                        key={st.value}
                        size="sm"
                        variant={item.state === st.value ? "default" : "outline"}
                        onClick={() =>
                          setChecklist((c) => c.map((x) => (x.id === item.id ? { ...x, state: st.value } : x)))
                        }
                      >
                        {st.icon} {st.label}
                      </Button>
                    ))}
                  </div>
                  <Input
                    placeholder="Observação da etapa"
                    value={item.note ?? ""}
                    onChange={(e) =>
                      setChecklist((c) => c.map((x) => (x.id === item.id ? { ...x, note: e.target.value } : x)))
                    }
                  />
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Adicionar etapa personalizada"
                  value={newStep}
                  onChange={(e) => setNewStep(e.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (newStep.trim().length < 2) return;
                    setChecklist((c) => [
                      ...c,
                      { id: `custom-${Date.now()}`, label: newStep.trim(), state: "pendente", note: null },
                    ]);
                    setNewStep("");
                  }}
                >
                  <Plus className="h-4 w-4" /> Adicionar
                </Button>
              </div>
            </div>
          )}

          {/* ETAPA 4 — FOTOS */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium">Fotos que irão para o relatório final</p>
                {props.photos.length === 0 ? (
                  <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                    Nenhuma foto registrada ainda — use o painel abaixo para enviar os registros finais.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {props.photos.map((p) => {
                      const on = photoIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setPhotoIds((ids) => (on ? ids.filter((x) => x !== p.id) : [...ids, p.id]))
                          }
                          className={`overflow-hidden rounded-md border text-left ${on ? "ring-2 ring-primary" : "opacity-60"}`}
                        >
                          <img src={p.photo_url} alt={p.caption ?? "Foto da obra"} className="h-24 w-full object-cover" />
                          <span className="block truncate p-1 text-[11px] text-muted-foreground">
                            {categoryMeta(p.category).label}
                            {p.caption ? ` • ${p.caption}` : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <WorkPhotosSection
                projectId={props.project?.id}
                clientId={props.client?.id}
                budgetId={props.order?.budget_id ?? undefined}
                showAll
                allowUpload
                defaultCategory="depois"
                title="Registro fotográfico final"
                description="Envie fotos de antes, durante e depois da execução."
              />
            </div>
          )}

          {/* ETAPA 5 — OBSERVAÇÕES */}
          {step === 4 && (
            <div className="grid gap-3">
              <div>
                <Label>Observações técnicas</Label>
                <Textarea rows={3} value={notes.technical} onChange={(e) => setNotes({ ...notes, technical: e.target.value })} />
              </div>
              <div>
                <Label>Recomendações ao cliente</Label>
                <Textarea rows={3} value={notes.recommendations} onChange={(e) => setNotes({ ...notes, recommendations: e.target.value })} />
              </div>
              <div>
                <Label>Manutenções futuras</Label>
                <Textarea rows={3} value={notes.maintenance} onChange={(e) => setNotes({ ...notes, maintenance: e.target.value })} />
              </div>
              <div>
                <Label>Pendências</Label>
                <Textarea rows={3} value={notes.pending} onChange={(e) => setNotes({ ...notes, pending: e.target.value })} />
              </div>
            </div>
          )}

          {/* ETAPA 6 — ASSINATURAS */}
          {step === 5 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-md border p-3">
                <Label>Assinatura do cliente *</Label>
                <Input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nome completo" />
                <SignaturePad onChange={setClientSig} height={150} />
                <p className="text-xs text-muted-foreground">Registrado em {dateBR(new Date())} às {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              <div className="space-y-2 rounded-md border p-3">
                <Label>Assinatura do responsável pela execução</Label>
                <Input value={workerName} onChange={(e) => setWorkerName(e.target.value)} placeholder="Nome do responsável" />
                <SignaturePad onChange={setWorkerSig} height={150} />
                <p className="text-xs text-muted-foreground">Data e hora são registradas automaticamente.</p>
              </div>
            </div>
          )}

          {/* ETAPA 7 — PAGAMENTO */}
          {step === 6 && (
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <Info label="Valor total" value={brl(props.finance.contracted)} />
                <Info label="Já recebido" value={brl(props.finance.received)} />
                <Info label="Saldo pendente" value={brl(props.finance.pending)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Valor recebido no encerramento</Label>
                  <Input value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="0,00" inputMode="decimal" />
                  {alreadyClosed && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Esta obra já foi encerrada: o recebimento existente será atualizado, sem criar um novo lançamento.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Forma de pagamento</Label>
                  <Select value={payMethod} onValueChange={setPayMethod}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                      ))}
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Saldo após este recebimento: <strong>{brl(pendingAfter)}</strong>
              </p>
            </div>
          )}

          {/* ETAPA 8 — GARANTIA */}
          {step === 7 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label>Prazo (meses)</Label>
                  <Input type="number" min={0} value={months} onChange={(e) => setMonths(e.target.value)} />
                </div>
                <Info label="Data inicial" value={dateBR(warranty.start)} />
                <Info label="Data final" value={dateBR(warranty.end)} />
              </div>
              <div>
                <Label>Observações da garantia</Label>
                <Textarea rows={5} value={terms} onChange={(e) => setTerms(e.target.value)} placeholder="Condições, exclusões e como acionar a garantia." />
              </div>
              <div className="rounded-md border bg-muted/40 p-3 text-sm">
                Ao confirmar: a obra passa para <strong>Concluída</strong>, o cronômetro é encerrado, a conclusão entra na
                linha do tempo e são gerados o Relatório Final, o Relatório Fotográfico, a OS finalizada, o Certificado de
                Garantia e o PDF consolidado — todos disponíveis na Central da Obra.
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" disabled={step === 0 || busy} onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="h-4 w-4" /> Voltar
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>
              Avançar <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={busy || props.saving}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Confirmar encerramento
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

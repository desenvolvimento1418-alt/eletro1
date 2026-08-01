import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/budget/SignaturePad";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2, XCircle, ShieldCheck, FileSignature, PencilLine } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { toast } from "sonner";

import { dispatchBudgetNotification } from "@/lib/notifications";

export const Route = createFileRoute("/orcamento/$token")({
  head: () => ({
    meta: [
      { title: "Orçamento" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClientBudgetView,
});

const REJECTION_REASONS = [
  "Valor acima do esperado",
  "Vou adiar a obra",
  "Escolhi outro profissional",
  "Preciso revisar o projeto",
  "Outro motivo",
];

function ClientBudgetView() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [changeMessage, setChangeMessage] = useState("");
  const [signerName, setSignerName] = useState("");
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const recordedViewRef = useRef(false);

  const query = useQuery({
    queryKey: ["public-budget", token],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_budget_by_token", { _token: token });
      if (error) throw error;
      return data as any;
    },
  });

  useEffect(() => {
    if (query.data && !query.data.error && !recordedViewRef.current) {
      recordedViewRef.current = true;
      (supabase as any).rpc("record_budget_view", { _token: token }).then(() => {
        qc.invalidateQueries({ queryKey: ["public-budget", token] });

        // Trigger notification event for 'viewed'
        if (query.data.user_id && query.data.id) {
          dispatchBudgetNotification(query.data.user_id, {
            eventType: "viewed",
            budgetId: query.data.id,
            budgetTitle: query.data.title || "Orçamento",
            clientName: query.data.client?.name,
            clientPhone: query.data.client?.phone || query.data.client?.whatsapp,
            grandTotal: Number(query.data.grand_total || 0),
          });
        }
      });
    }
  }, [query.data, token, qc]);

  const approve = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase as any).rpc("approve_budget_by_token", { _token: token });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      setApproveOpen(false);
      qc.invalidateQueries({ queryKey: ["public-budget", token] });
      toast.success("Orçamento aprovado com sucesso!");

      if (query.data?.user_id && query.data?.id) {
        dispatchBudgetNotification(query.data.user_id, {
          eventType: "approved",
          budgetId: query.data.id,
          budgetTitle: query.data.title || "Orçamento",
          clientName: query.data.client?.name,
          clientPhone: query.data.client?.phone || query.data.client?.whatsapp,
          grandTotal: Number(query.data.grand_total || 0),
        });
      }
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao aprovar."),
  });

  const reject = useMutation({
    mutationFn: async () => {
      const finalReason = reason === "Outro motivo" ? customReason : reason;
      const { data, error } = await (supabase as any).rpc("reject_budget_by_token", {
        _token: token,
        _reason: finalReason || null,
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      const finalReason = reason === "Outro motivo" ? customReason : reason;
      setRejectOpen(false);
      qc.invalidateQueries({ queryKey: ["public-budget", token] });
      toast.success("Sua resposta foi registrada.");

      if (query.data?.user_id && query.data?.id) {
        dispatchBudgetNotification(query.data.user_id, {
          eventType: "rejected",
          budgetId: query.data.id,
          budgetTitle: query.data.title || "Orçamento",
          clientName: query.data.client?.name,
          clientPhone: query.data.client?.phone || query.data.client?.whatsapp,
          grandTotal: Number(query.data.grand_total || 0),
          reason: finalReason,
        });
      }
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao registrar."),
  });

  const requestChange = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase as any).rpc("request_change_by_token", {
        _token: token,
        _message: changeMessage,
      });
      if (error) throw error;
      if (data?.error)
        throw new Error(
          data.error === "message_required"
            ? "Descreva o que precisa ser alterado (mínimo 5 caracteres)."
            : "Não foi possível registrar o pedido.",
        );
      return data;
    },
    onSuccess: () => {
      setChangeOpen(false);
      qc.invalidateQueries({ queryKey: ["public-budget", token] });
      toast.success("Pedido de alteração enviado ao profissional.");
      if (query.data?.user_id && query.data?.id) {
        dispatchBudgetNotification(query.data.user_id, {
          eventType: "change_requested",
          budgetId: query.data.id,
          budgetTitle: query.data.title || "Orçamento",
          clientName: query.data.client?.name,
          clientPhone: query.data.client?.phone || query.data.client?.whatsapp,
          grandTotal: Number(query.data.grand_total || 0),
          reason: changeMessage,
        });
      }
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao enviar pedido."),
  });

  const sign = useMutation({
    mutationFn: async () => {
      if (signerName.trim().length < 3) throw new Error("Informe seu nome completo.");
      if (!signatureData) throw new Error("Assine no campo indicado antes de confirmar.");
      const res = await fetch("/api/public/budget-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: signerName.trim(), signature: signatureData }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.error) {
        throw new Error(
          json?.error === "already_decided"
            ? "Este orçamento já foi finalizado."
            : "Não foi possível registrar a assinatura. Tente novamente.",
        );
      }
      return json;
    },
    onSuccess: () => {
      setSignOpen(false);
      qc.invalidateQueries({ queryKey: ["public-budget", token] });
      toast.success("Orçamento assinado digitalmente!");
      if (query.data?.user_id && query.data?.id) {
        dispatchBudgetNotification(query.data.user_id, {
          eventType: "signed",
          budgetId: query.data.id,
          budgetTitle: query.data.title || "Orçamento",
          clientName: query.data.client?.name,
          clientPhone: query.data.client?.phone || query.data.client?.whatsapp,
          grandTotal: Number(query.data.grand_total || 0),
        });
      }
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao assinar."),
  });



  if (query.isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Carregando orçamento…</div>;
  }

  const d = query.data;

  if (!d || d.error) {
    const err = d?.error;
    const msg =
      err === "not_found"
        ? "Este orçamento não existe ou o link é inválido."
        : err === "revoked"
          ? "Este link foi revogado pelo profissional."
          : err === "expired"
            ? "Este link expirou. Solicite um novo ao profissional."
            : "Não foi possível carregar o orçamento.";
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-3">
            <XCircle className="h-12 w-12 text-destructive mx-auto" />
            <h1 className="text-lg font-semibold">Link indisponível</h1>
            <p className="text-sm text-muted-foreground">{msg}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const items: any[] = d.items ?? [];
  const materials = items.filter((it) => it.item_kind === "material");
  const services = items.filter((it) => it.item_kind === "service");
  const customs = items.filter((it) => it.item_kind === "custom");
  const clientMaterials = materials.filter((it) => it.supplied_by === "client");
  const electricianMaterials = materials.filter((it) => (it.supplied_by ?? "electrician") === "electrician");

  const signedStatus = d.status === "assinado" || d.status === "concluido";
  const changeRequested = d.status === "revisao_solicitada";
  const approvedNotSigned = d.status === "aprovado";
  const decided = ["aprovado", "assinado", "recusado", "cancelado", "finalizado", "concluido"].includes(d.status);
  const professional = d.profile;
  const client = d.client;
  const project = d.project;

  const validUntil = d.sent_at && d.validity_days
    ? new Date(new Date(d.sent_at).getTime() + Number(d.validity_days) * 24 * 3600 * 1000)
    : null;

  return (
    <div className="min-h-screen bg-muted/30 py-6 px-3">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Header profissional */}
        <Card>
          <CardContent className="p-5 flex items-center gap-4 flex-wrap">
            {professional?.logo_url && (
              <img src={professional.logo_url} alt="Logo" className="h-14 w-14 rounded object-contain" />
            )}
            <div className="flex-1 min-w-0">
              <div className="text-lg font-bold text-primary">
                {professional?.company_name || professional?.full_name || "Profissional"}
              </div>
              <div className="text-xs text-muted-foreground">
                {professional?.phone} {professional?.email && `· ${professional.email}`}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground uppercase">Orçamento</div>
              <div className="font-mono text-sm">v{d.version}</div>
            </div>
          </CardContent>
        </Card>

        {/* Status atual */}
        {(decided || changeRequested) && (
          <Card
            className={`border-2 ${
              signedStatus || approvedNotSigned
                ? "border-success bg-success/5"
                : changeRequested
                  ? "border-warning bg-warning/5"
                  : "border-destructive bg-destructive/5"
            }`}
          >
            <CardContent className="p-4 flex items-center gap-3">
              {signedStatus ? (
                <FileSignature className="h-8 w-8 text-success shrink-0" />
              ) : approvedNotSigned ? (
                <CheckCircle2 className="h-8 w-8 text-success shrink-0" />
              ) : changeRequested ? (
                <PencilLine className="h-8 w-8 text-warning shrink-0" />
              ) : (
                <XCircle className="h-8 w-8 text-destructive shrink-0" />
              )}
              <div>
                <div className="font-semibold">
                  {signedStatus
                    ? "Orçamento assinado digitalmente"
                    : approvedNotSigned
                      ? "Orçamento aprovado"
                      : changeRequested
                        ? "Alteração solicitada"
                        : d.status === "recusado"
                          ? "Orçamento reprovado"
                          : d.status === "cancelado"
                            ? "Orçamento cancelado"
                            : "Orçamento finalizado"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {changeRequested
                    ? "Seu pedido foi enviado ao profissional. Ele deve retornar com uma nova versão."
                    : `Sua resposta foi registrada em ${new Date(
                        d.signed_at ?? d.approved_at ?? d.rejected_at ?? d.viewed_at ?? Date.now(),
                      ).toLocaleString("pt-BR")}`}
                </div>
                {signedStatus && d.signature_name && (
                  <div className="text-xs mt-1">Assinado por: {d.signature_name}</div>
                )}
                {signedStatus && d.signature_data && (
                  <img src={d.signature_data} alt="Assinatura do cliente" className="mt-2 h-14 object-contain" />
                )}
                {d.change_request && (
                  <div className="text-xs mt-1 italic">“{d.change_request}”</div>
                )}
                {d.rejection_reason && (
                  <div className="text-xs mt-1">Motivo: {d.rejection_reason}</div>
                )}
              </div>
            </CardContent>
          </Card>
        )}


        {/* Info do orçamento */}
        <Card>
          <CardContent className="p-5 space-y-2">
            <h1 className="text-xl font-bold">{d.title}</h1>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Cliente</div>
                <div>{client?.name ?? "—"}</div>
              </div>
              {project?.name && (
                <div>
                  <div className="text-xs text-muted-foreground">Obra</div>
                  <div>{project.name}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-muted-foreground">Emitido em</div>
                <div>{dateBR(d.created_at)}</div>
              </div>
              {validUntil && (
                <div>
                  <div className="text-xs text-muted-foreground">Válido até</div>
                  <div>{dateBR(validUntil)}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Materiais */}
        {electricianMaterials.length > 0 && (
          <SectionItems title="Materiais (fornecidos pelo eletricista)" items={electricianMaterials} showPrices />
        )}
        {clientMaterials.length > 0 && (
          <SectionItems
            title="Materiais (fornecidos pelo cliente)"
            items={clientMaterials}
            showPrices={false}
            footer="As quantidades apresentadas servem como referência para aquisição e podem ser ajustadas conforme as condições da obra."
          />
        )}

        {/* Serviços */}
        {services.length > 0 && (
          <SectionItems title="Mão de obra" items={services} showPrices />
        )}
        {customs.length > 0 && (
          <SectionItems title="Outros itens" items={customs} showPrices />
        )}

        {/* Totais */}
        <Card>
          <CardContent className="p-5 space-y-1 text-sm">
            <Row label="Materiais" value={brl(d.materials_total)} />
            <Row label="Mão de obra" value={brl(d.services_total)} />
            {Number(d.extra_cost) > 0 && (
              <Row label={d.extra_cost_label || "Extras"} value={brl(d.extra_cost)} />
            )}
            {Number(d.discount_value) > 0 && (
              <Row
                label={`Desconto (${d.discount_type === "percentual" ? "%" : "R$"})`}
                value={`- ${d.discount_type === "percentual" ? `${d.discount_value}%` : brl(d.discount_value)}`}
              />
            )}
            <div className="flex justify-between border-t pt-2 mt-2 font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{brl(d.grand_total)}</span>
            </div>
          </CardContent>
        </Card>

        {(d.payment_terms || d.observations) && (
          <Card>
            <CardContent className="p-5 space-y-3 text-sm">
              {d.payment_terms && (
                <div>
                  <div className="font-semibold">Condições de pagamento</div>
                  <div className="text-muted-foreground whitespace-pre-line">{d.payment_terms}</div>
                </div>
              )}
              {d.observations && (
                <div>
                  <div className="font-semibold">Observações</div>
                  <div className="text-muted-foreground whitespace-pre-line">{d.observations}</div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Decisão */}
        {(!decided || approvedNotSigned) && !changeRequested && (
          <Card className="border-primary/40">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Sua decisão será registrada, com data e hora, e enviada ao profissional.
              </div>

              {approvedNotSigned ? (
                <Button size="lg" className="w-full" onClick={() => setSignOpen(true)}>
                  <FileSignature className="h-5 w-5" /> Assinar digitalmente
                </Button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button size="lg" onClick={() => setApproveOpen(true)}>
                    <CheckCircle2 className="h-5 w-5" /> Aprovar orçamento
                  </Button>
                  <Button size="lg" variant="secondary" onClick={() => setSignOpen(true)}>
                    <FileSignature className="h-5 w-5" /> Aprovar e assinar
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => setChangeOpen(true)}>
                    <PencilLine className="h-5 w-5" /> Solicitar alteração
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => setRejectOpen(true)}
                  >
                    <XCircle className="h-5 w-5" /> Não aprovar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-muted-foreground py-4">
          Este orçamento foi gerado por {professional?.company_name || professional?.full_name || "profissional"}.
        </p>
      </div>

      {/* Confirmar aprovação */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar aprovação</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Você confirma a aprovação deste orçamento? Ao confirmar, sua decisão
            será registrada e enviada ao profissional.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>
              Voltar
            </Button>
            <Button onClick={() => approve.mutate()} disabled={approve.isPending}>
              {approve.isPending ? "Enviando…" : "Confirmar aprovação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reprovar */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Não aprovar orçamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Você deseja informar o motivo? (opcional)
            </p>
            <div className="space-y-1">
              {REJECTION_REASONS.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                  />
                  {r}
                </label>
              ))}
            </div>
            {reason === "Outro motivo" && (
              <div>
                <Label>Descreva o motivo</Label>
                <Textarea
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  rows={3}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={() => reject.mutate()}
              disabled={reject.isPending}
            >
              {reject.isPending ? "Enviando…" : "Confirmar não aprovação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Solicitar alteração */}
      <Dialog open={changeOpen} onOpenChange={setChangeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar alteração</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Descreva o que precisa ser ajustado. O profissional receberá seu pedido e poderá enviar uma nova versão.
            </p>
            <Label>O que deseja alterar?</Label>
            <Textarea
              value={changeMessage}
              onChange={(e) => setChangeMessage(e.target.value.slice(0, 2000))}
              rows={5}
              placeholder="Ex.: retirar os pontos da varanda e incluir mais 2 tomadas na cozinha."
            />
            <div className="text-xs text-muted-foreground text-right">{changeMessage.length}/2000</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChangeOpen(false)}>
              Voltar
            </Button>
            <Button
              onClick={() => requestChange.mutate()}
              disabled={requestChange.isPending || changeMessage.trim().length < 5}
            >
              {requestChange.isPending ? "Enviando…" : "Enviar pedido"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assinatura digital */}
      <Dialog open={signOpen} onOpenChange={setSignOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assinar orçamento digitalmente</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Ao assinar, você aprova este orçamento. Serão registrados seu nome, data, hora e dados de acesso para
              validade do aceite.
            </p>
            <div className="space-y-1">
              <Label>Nome completo</Label>
              <Input
                value={signerName}
                onChange={(e) => setSignerName(e.target.value.slice(0, 200))}
                placeholder="Seu nome completo"
              />
            </div>
            <div className="space-y-1">
              <Label>Assinatura</Label>
              <SignaturePad onChange={setSignatureData} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSignOpen(false)}>
              Voltar
            </Button>
            <Button
              onClick={() => sign.mutate()}
              disabled={sign.isPending || !signatureData || signerName.trim().length < 3}
            >
              {sign.isPending ? "Registrando…" : "Confirmar assinatura"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function SectionItems({
  title,
  items,
  showPrices,
  footer,
}: {
  title: string;
  items: any[];
  showPrices: boolean;
  footer?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <h3 className="font-semibold mb-3">{title}</h3>
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.id} className="flex justify-between gap-2 text-sm border-b last:border-0 pb-2 last:pb-0">
              <div className="min-w-0">
                <div className="font-medium truncate">{it.description}</div>
                <div className="text-xs text-muted-foreground">
                  {Number(it.quantity)} {it.unit}
                  {showPrices && ` · ${brl(it.unit_price)} / ${it.unit}`}
                </div>
              </div>
              {showPrices && (
                <div className="text-right font-medium shrink-0">{brl(it.total)}</div>
              )}
            </div>
          ))}
        </div>
        {footer && (
          <p className="text-xs text-muted-foreground italic mt-3 border-t pt-2">{footer}</p>
        )}
      </CardContent>
    </Card>
  );
}
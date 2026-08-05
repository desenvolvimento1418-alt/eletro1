import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, FileDown } from "lucide-react";
import { toast } from "sonner";
import { brl, dateBR } from "@/lib/format";
import { PAYMENT_METHODS, paymentMethodLabel, stripClosureTag, type FinanceSummary } from "@/lib/work-hub";
import { buildWorkFinance, buildCashFlow, buildProfitability, buildFinanceTimeline, financeAlerts } from "@/lib/finance";
import { FinanceStatusBadge } from "@/components/finance/FinanceMiniSummary";
import { generatePdfDocument, pdfFileNames } from "@/lib/pdf/pdf-service";
import { buildFinanceReportHTML } from "@/lib/work-hub-pdf";
import { useWorkFinanceExtras } from "@/hooks/useWorkFinanceExtras";
import { WorkExpensesCard } from "@/components/finance/WorkExpensesCard";
import { ReceivablesCard } from "@/components/finance/ReceivablesCard";
import { CashFlowCard, ProfitabilityCard } from "@/components/finance/CashFlowCards";
import { FinanceTimelineCard, FinanceAuditCard } from "@/components/finance/FinanceTimelineCard";
import { findSimilarPayments } from "@/lib/finance-duplicates";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  finance: FinanceSummary;
  payments: any[];
  paymentMethod?: string | null;
  onSave: (v: { id?: string; amount: number; method: string; paid_at: string; paid_time?: string | null; notes?: string | null }) => void;
  onDelete: (id: string) => void;
  onChangeMethod?: (method: string) => void;
  /** Contexto usado para gerar o relatório financeiro em PDF. */
  reportContext?: { profile: any; client: any; project: any; budget: any } | null;
  /** Vínculos usados para despesas, previsões e auditoria. */
  scope?: { projectId?: string | null; clientId?: string | null; budgetId?: string | null; workId?: string | null; orderId?: string | null };
  /** Custo de materiais do orçamento, usado no cálculo de rentabilidade. */
  materialCost?: number;
};

const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toTimeString().slice(0, 5);

/** Controle financeiro da obra: contratado, recebido, pendente e histórico. */
export function FinancialTab({ finance, payments, paymentMethod, onSave, onDelete, onChangeMethod, reportContext, scope, materialCost = 0 }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<string>(paymentMethod || PAYMENT_METHODS[0].value);
  const [paidAt, setPaidAt] = useState(today());
  const [paidTime, setPaidTime] = useState(now());
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [similar, setSimilar] = useState<any[] | null>(null);

  const extras = useWorkFinanceExtras(scope ?? {});
  const detailed = buildWorkFinance(finance.contracted, payments);
  const overdue = extras.receivables.filter((r) => (r.status ?? "previsto") === "previsto" && String(r.due_date) < today());
  const alerts = [
    ...financeAlerts(detailed),
    ...(overdue.length ? [`${overdue.length} recebimento(s) previsto(s) em atraso.`] : []),
  ];
  const cash = buildCashFlow(payments as any, extras.expenses as any);
  const profit = buildProfitability(finance.contracted, materialCost, cash.outflow);
  const timeline = buildFinanceTimeline({
    contracted: finance.contracted,
    budget: reportContext?.budget ?? null,
    payments: payments as any,
    expenses: extras.expenses as any,
    audit: extras.audit as any,
  });

  const start = (p?: any) => {
    setEditing(p ?? null);
    setAmount(Number(p?.amount ?? finance.pending) || 0);
    setMethod(p?.method ?? paymentMethod ?? PAYMENT_METHODS[0].value);
    setPaidAt(p?.paid_at ?? today());
    setPaidTime((p?.paid_time ?? now()).slice(0, 5));
    setNotes(stripClosureTag(p?.notes));
    setOpen(true);
  };

  const persist = (id?: string) => {
    onSave({ id, amount, method, paid_at: paidAt, paid_time: paidTime || null, notes: notes.trim() || null });
    setOpen(false);
    setSimilar(null);
  };

  const submit = () => {
    if (!amount) return;
    if (!editing?.id) {
      // Proteção contra duplicidades: avisa quando já existe lançamento semelhante.
      const found = findSimilarPayments(payments as any, { amount, method, paid_at: paidAt, notes });
      if (found.length) {
        setSimilar(found);
        return;
      }
    }
    persist(editing?.id);
  };

  const exportReport = async () => {
    if (!reportContext) return;
    setBusy(true);
    try {
      await generatePdfDocument({
        html: buildFinanceReportHTML({ ...reportContext, payments, finance: detailed }),
        fileName: pdfFileNames.report("Financeiro", reportContext.client?.name || reportContext.project?.name || "obra"),
        title: "Relatório Financeiro",
      });
    } catch (e) {
      toast.error((e as Error).message || "Falha ao gerar o PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="gap-2">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div className="min-w-0">
              <CardTitle className="text-base">💰 Resumo financeiro</CardTitle>
              <CardDescription>Valores contratados e recebidos desta obra.</CardDescription>
            </div>
            <FinanceStatusBadge finance={detailed} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Valor do orçamento" value={brl(detailed.contracted)} />
            <Metric label="Valor recebido" value={brl(detailed.received)} className="text-success" />
            <Metric label="Saldo pendente" value={brl(detailed.pending)} className="text-destructive" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Recebido</span>
              <span>{detailed.percent}%</span>
            </div>
            <Progress value={detailed.percent} className="h-2" />
          </div>

          {alerts.length > 0 && (
            <div className="space-y-1 rounded-md border border-warning/40 bg-warning/5 p-3">
              {alerts.map((a) => (
                <p key={a} className="text-xs font-medium text-warning">⚠ {a}</p>
              ))}
            </div>
          )}

          {onChangeMethod && (
            <div className="max-w-xs space-y-1.5">
              <Label>Forma de pagamento combinada</Label>
              <Select value={paymentMethod ?? ""} onValueChange={onChangeMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-2">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div className="min-w-0">
              <CardTitle className="text-base">Histórico de pagamentos</CardTitle>
              <CardDescription>{payments.length} lançamento(s).</CardDescription>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              {reportContext && (
                <Button size="sm" variant="outline" disabled={busy} onClick={exportReport}>
                  <FileDown className="h-4 w-4" /> Relatório
                </Button>
              )}
              <Button size="sm" onClick={() => start()}>
                <Plus className="h-4 w-4" /> Registrar pagamento
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {payments.length === 0 && (
            <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhum pagamento registrado.</p>
          )}
          {payments.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
              <div className="min-w-[160px] flex-1">
                <p className="font-semibold">{brl(p.amount)}</p>
                <p className="text-xs text-muted-foreground">
                  {dateBR(p.paid_at)}
                  {p.paid_time ? ` às ${String(p.paid_time).slice(0, 5)}` : ""} • {paymentMethodLabel(p.method)}
                  {p.notes ? ` • ${stripClosureTag(p.notes)}` : ""}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" aria-label="Editar pagamento" onClick={() => start(p)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Excluir pagamento" onClick={() => onDelete(p.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {scope && (
        <>
          <ReceivablesCard
            receivables={extras.receivables}
            onSave={(v) => extras.saveReceivable.mutate(v)}
            onDelete={(id) => extras.deleteReceivable.mutate(id)}
            onConfirm={(row) => extras.confirmReceivable.mutate(row)}
          />
          <WorkExpensesCard
            expenses={extras.expenses}
            onSave={(v) => extras.saveExpense.mutate(v)}
            onDelete={(id) => extras.deleteExpense.mutate(id)}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <CashFlowCard cash={cash} />
            <ProfitabilityCard profit={profit} />
          </div>
          <FinanceTimelineCard items={timeline} />
          <FinanceAuditCard rows={extras.audit} />
        </>
      )}



      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar pagamento" : "Registrar pagamento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor</Label>
                <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <Label>Data</Label>
                <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Hora</Label>
                <Input type="time" value={paidTime} onChange={(e) => setPaidTime(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Forma de pagamento</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Observação</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!similar} onOpenChange={(o) => !o && setSimilar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Recebimento semelhante encontrado</AlertDialogTitle>
            <AlertDialogDescription>
              Existe um recebimento semelhante para esta obra. Deseja atualizar o existente ou criar um novo?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1 rounded-md border p-3 text-sm">
            {(similar ?? []).map((s: any) => (
              <p key={s.id} className="truncate text-muted-foreground">
                {dateBR(s.paid_at)} · {paymentMethodLabel(s.method)} · <strong>{brl(Number(s.amount) || 0)}</strong>
              </p>
            ))}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button variant="outline" onClick={() => persist(similar?.[0]?.id)}>
              Atualizar existente
            </Button>
            <AlertDialogAction onClick={() => persist()}>Criar novo</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Metric({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold ${className}`}>{value}</p>
    </div>
  );
}

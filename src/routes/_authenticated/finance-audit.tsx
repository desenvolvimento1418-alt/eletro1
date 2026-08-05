import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pencil, Trash2, AlertTriangle, ArrowLeft } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { paymentMethodLabel, stripClosureTag } from "@/lib/work-hub";
import { expenseCategoryLabel } from "@/lib/finance";
import { auditActionLabel, auditEntityLabel } from "@/lib/finance-audit";
import { movementDate, type MovementRow } from "@/lib/finance-duplicates";
import { useFinanceAudit } from "@/hooks/useFinanceAudit";
import { EditPaymentDialog } from "@/components/finance/audit/EditPaymentDialog";
import { DeleteMovementDialog } from "@/components/finance/audit/DeleteMovementDialog";

export const Route = createFileRoute("/_authenticated/finance-audit")({
  head: () => ({
    meta: [
      { title: "Auditoria Financeira — Gestão elétrica" },
      { name: "description", content: "Revise, corrija e controle recebimentos e despesas, com histórico de alterações e detecção de duplicidades." },
      { property: "og:title", content: "Auditoria Financeira — Gestão elétrica" },
      { property: "og:description", content: "Controle de lançamentos financeiros com histórico e análise de duplicidades." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FinanceAuditPage,
});

type Filters = {
  clientId: string;
  projectId: string;
  from: string;
  to: string;
  minAmount: string;
  maxAmount: string;
  kind: string;
  actor: string;
};

const EMPTY: Filters = { clientId: "all", projectId: "all", from: "", to: "", minAmount: "", maxAmount: "", kind: "all", actor: "all" };

function FinanceAuditPage() {
  const { data, isLoading, duplicates, updatePayment, removeMovement } = useFinanceAudit();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [editing, setEditing] = useState<any>(null);
  const [deleting, setDeleting] = useState<{ kind: "payment" | "expense"; row: MovementRow } | null>(null);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));

  const projectName = useMemo(
    () => new Map((data?.projects ?? []).map((p: any) => [p.id as string, p.name as string])),
    [data],
  );
  const clientName = useMemo(
    () => new Map((data?.clients ?? []).map((c: any) => [c.id as string, c.name as string])),
    [data],
  );
  const projectClient = useMemo(
    () => new Map((data?.projects ?? []).map((p: any) => [p.id as string, p.client_id as string | null])),
    [data],
  );

  const actors = useMemo(() => {
    const names = new Set((data?.log ?? []).map((l: any) => String(l.actor_name ?? "")).filter(Boolean));
    return [...names];
  }, [data]);

  const matches = (row: MovementRow) => {
    const date = movementDate(row);
    const amount = Number(row.amount) || 0;
    const client = row.client_id ?? (row.project_id ? projectClient.get(row.project_id) ?? null : null);
    if (filters.clientId !== "all" && client !== filters.clientId) return false;
    if (filters.projectId !== "all" && row.project_id !== filters.projectId) return false;
    if (filters.from && date < filters.from) return false;
    if (filters.to && date > filters.to) return false;
    if (filters.minAmount && amount < Number(filters.minAmount)) return false;
    if (filters.maxAmount && amount > Number(filters.maxAmount)) return false;
    return true;
  };

  const payments = (data?.payments ?? []).filter(matches);
  const expenses = (data?.expenses ?? []).filter(matches);

  const log = (data?.log ?? []).filter((l: any) => {
    if (filters.actor !== "all" && String(l.actor_name ?? "") !== filters.actor) return false;
    if (filters.projectId !== "all" && l.project_id !== filters.projectId) return false;
    if (filters.kind !== "all" && l.entity !== filters.kind) return false;
    const date = String(l.created_at ?? "").slice(0, 10);
    if (filters.from && date < filters.from) return false;
    if (filters.to && date > filters.to) return false;
    return true;
  });

  const showPayments = filters.kind === "all" || filters.kind === "payment";
  const showExpenses = filters.kind === "all" || filters.kind === "expense";
  const duplicateCount = duplicates.payments.length + duplicates.expenses.length;

  if (isLoading || !data) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const label = (row: MovementRow) => {
    const cid = row.client_id ?? (row.project_id ? projectClient.get(row.project_id) ?? null : null);
    const proj = row.project_id ? projectName.get(row.project_id) ?? "Obra" : "Sem obra";
    return `${proj} · ${(cid && clientName.get(cid)) || "Sem cliente"}`;
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-3 pb-24 sm:p-4">
      <header className="space-y-1">
        <Link to="/finance" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao Financeiro
        </Link>
        <h1 className="text-xl font-bold">🔎 Auditoria Financeira</h1>
        <p className="text-sm text-muted-foreground">
          Revise lançamentos, corrija valores e identifique duplicidades sem alterar o funcionamento do financeiro.
        </p>
      </header>

      {duplicateCount > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="flex items-center gap-2 p-3 text-sm text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {duplicateCount} possível(is) duplicidade(s) encontrada(s). Confira na aba “Duplicidades”.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 p-4 pt-0 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Cliente">
            <Select value={filters.clientId} onValueChange={(v) => set("clientId", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {data.clients.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Projeto">
            <Select value={filters.projectId} onValueChange={(v) => set("projectId", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {data.projects.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Tipo de movimentação">
            <Select value={filters.kind} onValueChange={(v) => set("kind", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="payment">Recebimentos</SelectItem>
                <SelectItem value="expense">Despesas</SelectItem>
                <SelectItem value="receivable">Previsões</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Usuário responsável">
            <Select value={filters.actor} onValueChange={(v) => set("actor", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {actors.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="De"><Input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} /></Field>
          <Field label="Até"><Input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} /></Field>
          <Field label="Valor mínimo"><Input type="number" min={0} value={filters.minAmount} onChange={(e) => set("minAmount", e.target.value)} /></Field>
          <Field label="Valor máximo"><Input type="number" min={0} value={filters.maxAmount} onChange={(e) => set("maxAmount", e.target.value)} /></Field>
          <div className="sm:col-span-2 lg:col-span-4">
            <Button size="sm" variant="outline" onClick={() => setFilters(EMPTY)}>Limpar filtros</Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="recebimentos">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="recebimentos">Recebimentos</TabsTrigger>
          <TabsTrigger value="despesas">Despesas</TabsTrigger>
          <TabsTrigger value="duplicidades">Duplicidades {duplicateCount > 0 ? `(${duplicateCount})` : ""}</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="recebimentos" className="mt-3 space-y-2">
          {!showPayments || payments.length === 0 ? (
            <Empty text="Nenhum recebimento para os filtros aplicados." />
          ) : (
            payments.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{label(p)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {dateBR(p.paid_at)} · {paymentMethodLabel(p.method)}
                      {p.notes ? ` · ${stripClosureTag(p.notes)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-success">{brl(Number(p.amount) || 0)}</span>
                    <Button size="icon" variant="ghost" aria-label="Editar recebimento" onClick={() => setEditing(p)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Excluir recebimento" onClick={() => setDeleting({ kind: "payment", row: p })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="despesas" className="mt-3 space-y-2">
          {!showExpenses || expenses.length === 0 ? (
            <Empty text="Nenhuma despesa para os filtros aplicados." />
          ) : (
            expenses.map((e) => (
              <Card key={e.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {dateBR(e.spent_at)} · {expenseCategoryLabel(e.category)} · {label(e)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-destructive">{brl(Number(e.amount) || 0)}</span>
                    <Button size="icon" variant="ghost" aria-label="Excluir despesa" onClick={() => setDeleting({ kind: "expense", row: e })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="duplicidades" className="mt-3 space-y-3">
          {duplicateCount === 0 ? (
            <Empty text="Nenhuma duplicidade identificada. 🎉" />
          ) : (
            [...duplicates.payments, ...duplicates.expenses].map((g) => (
              <Card key={g.signature} className="border-warning/40">
                <CardHeader className="pb-2">
                  <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    {g.kind === "payment" ? "Recebimento" : "Despesa"} de {brl(g.amount)} em {dateBR(g.date)}
                    <Badge variant="outline">{g.rows.length} registros</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 p-4 pt-0">
                  <p className="text-xs text-muted-foreground">{label(g.rows[0]!)}</p>
                  {g.rows.map((row, i) => (
                    <div key={row.id} className="flex items-center justify-between gap-2 border-b pb-2 text-sm last:border-0">
                      <span className="truncate text-muted-foreground">
                        {i === 0 ? "Original" : `Cópia ${i}`} · {dateBR(movementDate(row))}
                        {row.notes || row.description ? ` · ${stripClosureTag(row.notes ?? row.description)}` : ""}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {g.kind === "payment" && (
                          <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setEditing(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Excluir duplicidade"
                          onClick={() => setDeleting({ kind: g.kind, row })}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="historico" className="mt-3 space-y-2">
          {log.length === 0 ? (
            <Empty text="Nenhuma alteração registrada para os filtros aplicados." />
          ) : (
            log.map((l: any) => (
              <Card key={l.id}>
                <CardContent className="space-y-1 p-3">
                  <p className="text-sm font-medium">
                    {auditEntityLabel(l.entity)} {auditActionLabel(l.action)}
                    {l.field ? ` · ${l.field}` : ""}
                  </p>
                  {(l.old_value || l.new_value) && (
                    <p className="text-xs text-muted-foreground">
                      Antes: <strong>{l.old_value ?? "—"}</strong> · Depois: <strong>{l.new_value ?? "—"}</strong>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {l.actor_name ?? "Usuário"} · {new Date(l.created_at).toLocaleString("pt-BR")}
                    {l.project_id ? ` · ${projectName.get(l.project_id) ?? "Obra"}` : ""}
                  </p>
                  {l.metadata?.motivo ? <p className="text-xs text-muted-foreground">Motivo: {l.metadata.motivo}</p> : null}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <EditPaymentDialog
        payment={editing}
        onClose={() => setEditing(null)}
        onSave={(v) => updatePayment.mutate(v)}
      />
      <DeleteMovementDialog
        open={!!deleting}
        title={deleting?.kind === "expense" ? "Excluir despesa?" : "Excluir recebimento?"}
        onCancel={() => setDeleting(null)}
        onConfirm={(reason) => {
          if (deleting) removeMovement.mutate({ ...deleting, reason });
          setDeleting(null);
        }}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Card>
      <CardContent className="p-6 text-center text-sm text-muted-foreground">{text}</CardContent>
    </Card>
  );
}

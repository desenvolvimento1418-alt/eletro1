import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, ChevronRight, ArrowRightLeft, History, Loader2 } from "lucide-react";
import { brl, dateBR } from "@/lib/format";
import { statusMeta } from "@/lib/budget-lifecycle";
import { isApprovedBudget } from "@/lib/work-hub-central";

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "elaboracao", label: "🟡 Em elaboração" },
  { key: "enviado", label: "🔵 Enviado" },
  { key: "aprovado", label: "🟢 Aprovado" },
  { key: "recusado", label: "🔴 Reprovado" },
  { key: "cancelado", label: "⚪ Cancelado" },
];

function matchFilter(status: string, key: string) {
  if (key === "todos") return true;
  if (key === "elaboracao") return ["rascunho", "em_elaboracao", "revisao_solicitada"].includes(status);
  if (key === "enviado") return ["enviado", "visualizado", "em_negociacao"].includes(status);
  if (key === "aprovado") return ["aprovado", "assinado", "concluido"].includes(status);
  if (key === "recusado") return status === "recusado";
  if (key === "cancelado") return status === "cancelado";
  return true;
}

interface Props {
  budgets: any[];
  onNewBudget: () => void;
  onConvert: (budgetId: string) => void;
  converting: boolean;
  onOpenHistory: (clientId: string, clientName: string) => void;
}

/** Área de Orçamentos da Central da Obra. */
export function CentralBudgetsPanel({ budgets, onNewBudget, onConvert, converting, onOpenHistory }: Props) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("todos");

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return budgets.filter((b) => {
      if (!matchFilter(String(b.status ?? ""), filter)) return false;
      if (!term) return true;
      return (
        String(b.title ?? "").toLowerCase().includes(term) ||
        String(b.clients?.name ?? "").toLowerCase().includes(term)
      );
    });
  }, [budgets, q, filter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por cliente ou orçamento" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button onClick={onNewBudget} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> Novo Orçamento
        </Button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === f.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhum orçamento nesta visão.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {list.map((b) => {
            const meta = statusMeta(b.status);
            const approved = isApprovedBudget(b.status);
            return (
              <Card key={b.id} className="overflow-hidden">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{b.clients?.name ?? "Sem cliente"}</p>
                      <p className="text-xs text-muted-foreground truncate">{b.title}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${meta.className}`}>
                      {meta.icon} {meta.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{dateBR(b.created_at)}</span>
                    <span className="font-bold text-foreground tabular-nums">{brl(Number(b.grand_total) || 0)}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Button asChild size="sm" variant="outline" className="gap-1">
                      <Link to="/budgets/$id" params={{ id: b.id }}>
                        Abrir <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {approved && (
                      <Button size="sm" className="gap-1" disabled={converting} onClick={() => onConvert(b.id)}>
                        {converting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRightLeft className="h-3.5 w-3.5" />}
                        {b.project_id ? "Abrir obra vinculada" : "Converter em obra"}
                      </Button>
                    )}
                    {b.client_id && (
                      <Button size="sm" variant="ghost" className="gap-1" onClick={() => onOpenHistory(b.client_id, b.clients?.name ?? "Cliente")}>
                        <History className="h-3.5 w-3.5" /> Histórico
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

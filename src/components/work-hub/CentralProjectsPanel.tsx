import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ChevronRight, History, HardHat } from "lucide-react";
import { brl, dateBR, STATUS_LABELS } from "@/lib/format";
import { financeStatus } from "@/lib/finance";

const FILTERS = [
  { key: "todos", label: "Todas" },
  { key: "em_andamento", label: "Em andamento" },
  { key: "planejamento", label: "Planejamento" },
  { key: "concluido", label: "Concluídas" },
];

interface Props {
  projects: any[];
  budgets: any[];
  payments: any[];
  onOpenHistory: (clientId: string, clientName: string) => void;
}

/** Área de Projetos / Obras da Central da Obra. */
export function CentralProjectsPanel({ projects, budgets, payments, onOpenHistory }: Props) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("todos");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (filter === "em_andamento" && p.status !== "em_andamento") return false;
        if (filter === "planejamento" && !["planejamento", "levantamento", "orcamento"].includes(String(p.status))) return false;
        if (filter === "concluido" && !["concluido", "concluida", "finalizado"].includes(String(p.status))) return false;
        if (!term) return true;
        return (
          String(p.name ?? "").toLowerCase().includes(term) ||
          String(p.clients?.name ?? "").toLowerCase().includes(term)
        );
      })
      .map((p) => {
        const pb = budgets.filter((b) => b.project_id === p.id);
        const contracted = pb
          .filter((b) => ["aprovado", "assinado", "concluido", "finalizado"].includes(String(b.status)))
          .reduce((s, b) => s + (Number(b.grand_total) || 0), 0);
        const received = payments
          .filter((pay) => pay.project_id === p.id || pb.some((b) => b.id === pay.budget_id))
          .reduce((s, pay) => s + (Number(pay.amount) || 0), 0);
        return { p, contracted, received, pending: Math.max(0, contracted - received), fin: financeStatus(contracted, received) };
      });
  }, [projects, budgets, payments, q, filter]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Buscar obra ou cliente" value={q} onChange={(e) => setQ(e.target.value)} />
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

      {rows.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhuma obra nesta visão.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {rows.map(({ p, contracted, received, pending, fin }) => (
            <Card key={p.id}>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{p.clients?.name ?? "Sem cliente"}</p>
                    <p className="text-xs text-muted-foreground truncate">{p.name}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                    {STATUS_LABELS[p.status] ?? p.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <div className="rounded-lg bg-muted/50 p-1.5">
                    <p className="text-muted-foreground">Previsto</p>
                    <p className="font-bold tabular-nums">{brl(contracted)}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-1.5">
                    <p className="text-muted-foreground">Recebido</p>
                    <p className="font-bold tabular-nums">{brl(received)}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-1.5">
                    <p className="text-muted-foreground">Saldo</p>
                    <p className="font-bold tabular-nums">{brl(pending)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${fin.className}`}>{fin.emoji} {fin.label}</span>
                  <span className="text-[11px] text-muted-foreground">{dateBR(p.created_at)}</span>
                  <div className="flex-1" />
                  <Button asChild size="sm" className="gap-1">
                    <Link to="/work-hub/$id" params={{ id: p.id }} search={{ kind: "project" as const }}>
                      <HardHat className="h-3.5 w-3.5" /> Central <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {p.client_id && (
                    <Button size="sm" variant="ghost" className="gap-1" onClick={() => onOpenHistory(p.client_id, p.clients?.name ?? "Cliente")}>
                      <History className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

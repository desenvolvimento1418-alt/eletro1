import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { brl } from "@/lib/format";
import { RECEIVABLE_FILTERS, filterWorks, isLateWork, type ReceivableFilter } from "@/lib/finance-business";
import type { ProjectFinance } from "@/hooks/useFinanceOverview";

/** Contas a receber consolidadas por obra/cliente. */
export function AccountsReceivableTable({ works }: { works: ProjectFinance[] }) {
  const [filter, setFilter] = useState<ReceivableFilter>("todos");
  const [term, setTerm] = useState("");

  const rows = useMemo(() => {
    const q = term.trim().toLowerCase();
    return filterWorks(works, filter)
      .filter((w) => !q || w.clientName.toLowerCase().includes(q) || w.projectName.toLowerCase().includes(q))
      .sort((a, b) => b.pending - a.pending);
  }, [works, filter, term]);

  const totalPending = rows.reduce((s, w) => s + w.pending, 0);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar cliente ou obra"
          className="pl-9"
        />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {RECEIVABLE_FILTERS.map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={filter === f.value ? "default" : "outline"}
            className="shrink-0"
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {rows.length} obra(s) · pendente {brl(totalPending)}
      </p>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhum registro encontrado.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {rows.map((w) => (
            <Card key={w.projectId}>
              <CardContent className="space-y-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{w.clientName}</p>
                    <p className="truncate text-xs text-muted-foreground">{w.projectName}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge variant={w.status.key === "quitado" ? "secondary" : "outline"}>{w.status.label}</Badge>
                    {isLateWork(w) ? <span className="text-[11px] text-destructive">⏰ {w.daysPending} dias</span> : null}
                  </div>
                </div>

                <Progress value={w.percent} className="h-1.5" />

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Contratado</p>
                    <p className="font-semibold">{brl(w.contracted)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Recebido</p>
                    <p className="font-semibold text-success">{brl(w.received)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Pendente</p>
                    <p className="font-semibold text-destructive">{brl(w.pending)}</p>
                  </div>
                </div>

                <Button asChild size="sm" variant="outline" className="w-full">
                  <Link to="/work-hub/$id" params={{ id: w.projectId }}>
                    Central da Obra <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { HardHat, ChevronRight } from "lucide-react";
import { brl } from "@/lib/format";
import type { WorkFinance } from "@/lib/finance";

export type OngoingWork = {
  id: string;
  projectId: string | null;
  client: string;
  serviceType: string | null;
  statusLabel: string;
  statusClass: string;
  percent: number;
  finance?: WorkFinance | null;
};

/**
 * Card de destaque na Home com as obras em andamento e
 * acesso direto à Central da Obra.
 */
export function OngoingWorksCard({ works }: { works: OngoingWork[] }) {
  if (!works.length) return null;

  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <HardHat className="h-5 w-5 text-primary" /> Obras em andamento
        </CardTitle>
        <CardDescription>Acompanhe a execução e abra a Central da Obra com um toque.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {works.map((w) => (
          <div key={w.id} className="space-y-2 rounded-xl border bg-card p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{w.client}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {w.serviceType ? String(w.serviceType).replace(/_/g, " ") : "Serviço não informado"}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${w.statusClass}`}>
                {w.statusLabel}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>Execução</span>
                <span>{w.percent}%</span>
              </div>
              <Progress value={w.percent} className="h-2" />
            </div>

            {w.finance && w.finance.contracted > 0 && (
              <p className="text-[11px] text-muted-foreground">
                Recebido {brl(w.finance.received)} de {brl(w.finance.contracted)} · saldo{" "}
                <span className="font-semibold text-foreground">{brl(w.finance.pending)}</span>
              </p>
            )}

            <Button asChild size="sm" className="w-full">
              <Link
                to="/work-hub/$id"
                params={{ id: w.projectId ?? w.id }}
                search={{ kind: (w.projectId ? "project" : "work") as "project" | "work" }}
              >
                🏗 Abrir Central da Obra <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

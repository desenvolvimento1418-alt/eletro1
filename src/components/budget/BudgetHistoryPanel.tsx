import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { type BudgetEvent } from "@/lib/budget-share";
import { timelineMeta } from "@/lib/budget-lifecycle";
import { dateTimeBR } from "@/lib/format";

export function BudgetHistoryPanel({ budgetId }: { budgetId: string }) {
  const q = useQuery({
    queryKey: ["budget-events", budgetId],
    queryFn: async () => {
      const { data } = await supabase
        .from("budget_events")
        .select("*")
        .eq("budget_id", budgetId)
        .order("created_at", { ascending: false });
      return (data ?? []) as unknown as BudgetEvent[];
    },
  });

  const events = q.data ?? [];

  return (
    <Card className="no-print">
      <CardContent className="p-4">
        <h3 className="font-semibold mb-3 text-sm">Histórico do orçamento</h3>
        {events.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum evento registrado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {events.map((e) => {
              const meta = timelineMeta(e.event_type);
              return (
                <li key={e.id} className="text-sm border-l-2 border-primary/40 pl-3 py-1">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-medium">
                      {meta.icon} {meta.label}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {dateTimeBR(e.created_at)}
                    </span>
                  </div>
                  {e.actor === "client" && (
                    <div className="text-xs text-muted-foreground">Ação do cliente</div>
                  )}
                  {e.event_type === "rejected" && e.metadata?.reason && (
                    <div className="text-xs mt-0.5">
                      Motivo: <span className="italic">{e.metadata.reason}</span>
                    </div>
                  )}
                  {e.event_type === "change_requested" && e.metadata?.message && (
                    <div className="text-xs mt-0.5">
                      Pedido: <span className="italic">{e.metadata.message}</span>
                    </div>
                  )}
                  {e.event_type === "signed" && (
                    <div className="text-xs mt-0.5 text-success">
                      Assinado por {e.metadata?.name ?? "cliente"}
                      {e.metadata?.ip ? ` · IP ${e.metadata.ip}` : ""}
                    </div>
                  )}
                  {e.event_type === "new_version" && e.metadata?.new_version && (
                    <div className="text-xs mt-0.5">
                      Substituído pela versão V{e.metadata.new_version}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

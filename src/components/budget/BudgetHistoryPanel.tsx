import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { EVENT_LABELS, type BudgetEvent } from "@/lib/budget-share";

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
        <h3 className="font-semibold mb-3 text-sm">Histórico</h3>
        {events.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum evento registrado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {events.map((e) => (
              <li key={e.id} className="text-sm border-l-2 border-primary/40 pl-3 py-1">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-medium">{EVENT_LABELS[e.event_type] ?? e.event_type}</span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(e.created_at).toLocaleString("pt-BR")}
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
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

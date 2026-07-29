import { Card, CardContent } from "@/components/ui/card";
import { dateBR } from "@/lib/format";

interface ProjectHistoryTabProps {
  historyLogs: any[];
}

export function ProjectHistoryTab({ historyLogs }: ProjectHistoryTabProps) {
  return (
    <Card>
      <CardContent className="p-4">
        {historyLogs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma atividade registrada.</p>
        ) : (
          <ul className="space-y-3">
            {historyLogs.map((h) => (
              <li key={h.id} className="text-sm border-b pb-2 last:border-0 last:pb-0">
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span className="font-medium text-foreground uppercase tracking-wide">
                    {h.action.replace("_", " ")}
                  </span>
                  <span>{dateBR(h.created_at)}</span>
                </div>
                <p className="mt-0.5 text-muted-foreground">{h.details}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
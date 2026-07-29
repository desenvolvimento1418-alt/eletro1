import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { brl, STATUS_LABELS } from "@/lib/format";
import { FileText, ChevronRight } from "lucide-react";

interface ProjectBudgetsTabProps {
  budgets: any[];
}

export function ProjectBudgetsTab({ budgets }: ProjectBudgetsTabProps) {
  if (budgets.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          Nenhum orçamento gerado ainda para este projeto.
        </CardContent>
      </Card>
    );
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "aprovado":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold";
      case "enviado":
      case "visualizado":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-semibold";
      case "recusado":
      case "reprovado":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 font-semibold";
      default:
        return "bg-secondary text-muted-foreground font-medium";
    }
  };

  return (
    <div className="space-y-2">
      {budgets.map((b) => (
        <Link key={b.id} to="/budgets/$id" params={{ id: b.id }} className="block">
          <Card className="hover:border-primary transition cursor-pointer">
            <CardContent className="p-3 flex justify-between items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm flex items-center gap-1.5 truncate">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate">{b.title}</span>
                  <span className="text-xs text-muted-foreground font-normal shrink-0">v{b.version}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${getStatusBadgeClass(b.status)}`}>
                    {STATUS_LABELS[b.status] ?? b.status}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="font-bold text-sm text-primary">{brl(b.grand_total)}</div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
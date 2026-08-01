import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CHECK_STATES, checkStateMeta, parseChecklist, type OSChecklistItem } from "@/lib/service-order";

type Props = {
  checklist: unknown;
  disabled?: boolean;
  onChange: (items: OSChecklistItem[]) => void;
};

/** Checklist técnico de execução com estados executado / não executado / pendente. */
export function ChecklistTab({ checklist, disabled, onChange }: Props) {
  const items = parseChecklist(checklist);

  const patch = (id: string, values: Partial<OSChecklistItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...values } : i)));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">✅ Checklist de execução</CardTitle>
        <CardDescription>Marque cada etapa conforme o andamento dos serviços.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {disabled && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Gere a Ordem de Serviço para usar o checklist de execução.
          </p>
        )}
        {!disabled && items.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhuma etapa cadastrada na OS.</p>
        )}
        {items.map((item) => (
          <div key={item.id} className="space-y-2 rounded-md border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{item.label}</p>
              <Badge className={checkStateMeta(item.state).className}>
                {checkStateMeta(item.state).icon} {checkStateMeta(item.state).label}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CHECK_STATES.map((s) => (
                <Button
                  key={s.value}
                  size="sm"
                  variant={item.state === s.value ? "default" : "outline"}
                  onClick={() => patch(item.id, { state: s.value })}
                >
                  {s.icon} {s.label}
                </Button>
              ))}
            </div>
            <Input
              placeholder="Observação da etapa"
              value={item.note ?? ""}
              onChange={(e) => patch(item.id, { note: e.target.value })}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GitCompare, GitBranch } from "lucide-react";
import { brl, dateTimeBR } from "@/lib/format";
import {
  fetchBudgetVersions,
  fetchItemsForBudgets,
  diffBudgetItems,
  statusMeta,
  type BudgetVersion,
} from "@/lib/budget-lifecycle";

export function BudgetVersionsPanel({ budgetId }: { budgetId: string }) {
  const [compareOpen, setCompareOpen] = useState(false);
  const [pair, setPair] = useState<[string, string] | null>(null);

  const q = useQuery({
    queryKey: ["budget-versions", budgetId],
    queryFn: () => fetchBudgetVersions(budgetId),
  });

  const versions = q.data ?? [];
  if (versions.length <= 1) return null;

  const openCompare = (a: string, b: string) => {
    setPair([a, b]);
    setCompareOpen(true);
  };

  return (
    <Card className="no-print">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-primary" /> Versões deste orçamento
          </h3>
          <span className="text-xs text-muted-foreground">{versions.length} versões</span>
        </div>

        <ul className="space-y-1.5">
          {versions.map((v, idx) => {
            const meta = statusMeta(v.status);
            const prev = versions[idx - 1];
            return (
              <li
                key={v.id}
                className={`rounded-md border p-2.5 text-sm flex items-center gap-2 flex-wrap ${
                  v.id === budgetId ? "border-primary bg-primary/5" : ""
                }`}
              >
                <span className="font-mono font-semibold">V{v.version}</span>
                <Badge variant="secondary" className={meta.className}>
                  {meta.icon} {meta.label}
                </Badge>
                <span className="text-xs text-muted-foreground">{dateTimeBR(v.created_at)}</span>
                <span className="ml-auto font-semibold">{brl(Number(v.grand_total))}</span>
                <div className="flex gap-1 w-full sm:w-auto">
                  {v.id !== budgetId && (
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/budgets/$id" params={{ id: v.id }}>
                        Abrir
                      </Link>
                    </Button>
                  )}
                  {prev && (
                    <Button variant="outline" size="sm" onClick={() => openCompare(prev.id, v.id)}>
                      <GitCompare className="h-3.5 w-3.5" /> Comparar com V{prev.version}
                    </Button>
                  )}
                </div>
                {v.signed_at && (
                  <div className="w-full text-xs text-success">
                    ✍️ Assinado por {v.signature_name} em {dateTimeBR(v.signed_at)}
                  </div>
                )}
                {v.change_request && (
                  <div className="w-full text-xs text-warning">✎ Alteração pedida: {v.change_request}</div>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>

      <VersionCompareDialog
        open={compareOpen}
        onOpenChange={setCompareOpen}
        pair={pair}
        versions={versions}
      />
    </Card>
  );
}

function VersionCompareDialog({
  open,
  onOpenChange,
  pair,
  versions,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pair: [string, string] | null;
  versions: BudgetVersion[];
}) {
  const q = useQuery({
    queryKey: ["budget-version-diff", pair?.[0], pair?.[1]],
    enabled: open && !!pair,
    queryFn: async () => {
      const map = await fetchItemsForBudgets([pair![0], pair![1]]);
      return diffBudgetItems(map[pair![0]] ?? [], map[pair![1]] ?? []);
    },
  });

  const vA = versions.find((v) => v.id === pair?.[0]);
  const vB = versions.find((v) => v.id === pair?.[1]);
  const diff = q.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Comparar V{vA?.version} → V{vB?.version}
          </DialogTitle>
        </DialogHeader>

        {!diff ? (
          <p className="text-sm text-muted-foreground">Carregando comparação…</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-md bg-muted/50 p-3">
              <span>Total V{vA?.version}: {brl(Number(vA?.grand_total ?? diff.oldTotal))}</span>
              <span className="font-semibold">
                Total V{vB?.version}: {brl(Number(vB?.grand_total ?? diff.newTotal))}
              </span>
            </div>

            <DiffGroup title="Itens adicionados" color="text-success" items={diff.added} mode="new" />
            <DiffGroup title="Itens removidos" color="text-destructive" items={diff.removed} mode="old" />
            <DiffGroup title="Itens alterados" color="text-warning" items={diff.changed} mode="both" />

            {diff.added.length + diff.removed.length + diff.changed.length === 0 && (
              <p className="text-muted-foreground">Nenhuma diferença nos itens entre as versões.</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DiffGroup({
  title,
  color,
  items,
  mode,
}: {
  title: string;
  color: string;
  items: any[];
  mode: "new" | "old" | "both";
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <div className={`text-xs font-semibold uppercase tracking-wide ${color}`}>
        {title} ({items.length})
      </div>
      <ul className="space-y-1">
        {items.map((it) => (
          <li key={it.key} className="rounded border p-2">
            <div className="font-medium">{it.description}</div>
            <div className="text-xs text-muted-foreground">
              {mode === "both" ? (
                <>
                  {it.oldQuantity} {it.unit} × {brl(it.oldUnitPrice)} → {it.newQuantity} {it.unit} ×{" "}
                  {brl(it.newUnitPrice)} · {brl(it.oldTotal)} → <strong>{brl(it.newTotal)}</strong>
                </>
              ) : mode === "new" ? (
                <>
                  {it.newQuantity} {it.unit} × {brl(it.newUnitPrice)} = {brl(it.newTotal)}
                </>
              ) : (
                <>
                  {it.oldQuantity} {it.unit} × {brl(it.oldUnitPrice)} = {brl(it.oldTotal)}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

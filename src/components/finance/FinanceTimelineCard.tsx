import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { brl, dateTimeBR } from "@/lib/format";
import { auditActionLabel, auditEntityLabel } from "@/lib/finance-audit";
import type { FinanceTimelineItem } from "@/lib/finance";

/** Linha do tempo financeira da obra. */
export function FinanceTimelineCard({ items }: { items: FinanceTimelineItem[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">🕓 Histórico financeiro</CardTitle>
        <CardDescription>Tudo que aconteceu com o dinheiro desta obra.</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Ainda não há movimentações financeiras.
          </p>
        ) : (
          <ol className="relative space-y-4 border-l pl-5">
            {items.map((i) => (
              <li key={i.id} className="relative">
                <span className="absolute -left-[27px] flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[11px]">
                  {i.emoji}
                </span>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium">{i.title}</p>
                  {typeof i.amount === "number" && (
                    <span className={`text-sm font-bold ${i.amount < 0 ? "text-destructive" : "text-success"}`}>
                      {i.amount < 0 ? "- " : "+ "}
                      {brl(Math.abs(i.amount))}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {dateTimeBR(i.date)}
                  {i.detail ? ` • ${i.detail}` : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

/** Auditoria interna: quem alterou o quê e quando. */
export function FinanceAuditCard({ rows }: { rows: any[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">🔍 Auditoria financeira</CardTitle>
        <CardDescription>Registro de criações, edições e exclusões.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Nenhuma alteração registrada.
          </p>
        )}
        {rows.map((r) => (
          <div key={r.id} className="rounded-md border p-3 text-sm">
            <p className="font-medium">
              {auditActionLabel(r.action)} · {auditEntityLabel(r.entity)}
            </p>
            <p className="text-xs text-muted-foreground">
              {dateTimeBR(r.created_at)}
              {r.field ? ` • ${r.field}: ${r.old_value ?? "—"} → ${r.new_value ?? "—"}` : ""}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

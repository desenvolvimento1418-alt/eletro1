import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dateBR, dateTimeBR } from "@/lib/format";
import { hhmm, type HubTimelineEntry } from "@/lib/work-hub";

/** Linha do tempo unificada da obra (cronômetro, OS, fotos, ocorrências e pagamentos). */
export function TimelineTab({ entries }: { entries: HubTimelineEntry[] }) {
  const groups = entries.reduce<Record<string, HubTimelineEntry[]>>((acc, e) => {
    const day = dateBR(e.at);
    (acc[day] ??= []).push(e);
    return acc;
  }, {});

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">📍 Linha do tempo</CardTitle>
        <CardDescription>Todos os eventos registrados automaticamente durante a obra.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {entries.length === 0 && (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhum evento registrado ainda.</p>
        )}
        {Object.entries(groups).map(([day, list]) => (
          <div key={day} className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{day}</p>
            <ol className="relative space-y-3 border-l pl-5">
              {list.map((e) => (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[29px] flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${e.className}`}>
                    {e.icon}
                  </span>
                  <p className="text-sm font-medium">
                    <span className="mr-2 font-mono text-xs text-muted-foreground">{hhmm(e.at)}</span>
                    {e.title}
                  </p>
                  {e.detail && <p className="text-xs text-muted-foreground">{e.detail}</p>}
                </li>
              ))}
            </ol>
          </div>
        ))}
        {entries.length > 0 && (
          <p className="text-[11px] text-muted-foreground">Última atualização: {dateTimeBR(entries[0].at)}</p>
        )}
      </CardContent>
    </Card>
  );
}

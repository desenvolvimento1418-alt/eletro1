import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Play, Pause, Square, Timer, Plus } from "lucide-react";
import { useWorkTimer } from "@/hooks/useWorkTimer";
import {
  PAUSE_REASONS,
  describeEvent,
  eventMeta,
  fmtClock,
  fmtDateTime,
  fmtDuration,
  fmtHoursShort,
} from "@/lib/work-timer";

type Props = {
  workId: string;
  /** minutos previstos (do agendamento) */
  plannedMinutes?: number | null;
  compact?: boolean;
};

export function WorkTimerPanel({ workId, plannedMinutes, compact }: Props) {
  const { events, summary, isLoading, log } = useWorkTimer(workId);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [reason, setReason] = useState<string>(PAUSE_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");

  const busy = log.isPending;
  const plannedMs = plannedMinutes ? plannedMinutes * 60_000 : null;

  const confirmPause = () => {
    const r = reason === "Outro" ? customReason.trim() || "Outro" : reason;
    log.mutate({ type: "pause", reason: r });
    setPauseOpen(false);
    setCustomReason("");
  };

  return (
    <Card>
      <CardContent className={compact ? "p-3 space-y-3" : "p-4 space-y-4"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Timer className="h-4 w-4" /> Cronômetro da obra
          </p>
          <StateBadge state={summary.state} reason={summary.currentPauseReason} />
        </div>

        {/* Mostrador */}
        <div className="text-center">
          <p
            className={`font-mono font-bold tabular-nums ${compact ? "text-3xl" : "text-5xl"} ${
              summary.state === "running" ? "text-success" : summary.state === "paused" ? "text-warning" : ""
            }`}
          >
            {fmtDuration(summary.netMs)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Tempo líquido de execução</p>
        </div>

        {/* Controles */}
        <div className="flex flex-wrap gap-2 justify-center">
          {(summary.state === "idle" || summary.state === "finished") && (
            <Button onClick={() => log.mutate({ type: "start" })} disabled={busy}>
              <Play className="h-4 w-4 mr-1" />
              {summary.state === "finished" ? "Reiniciar obra" : "Iniciar Obra"}
            </Button>
          )}
          {summary.state === "running" && (
            <>
              <Button variant="outline" onClick={() => setPauseOpen(true)} disabled={busy}>
                <Pause className="h-4 w-4 mr-1" /> Pausar
              </Button>
              <Button variant="destructive" onClick={() => log.mutate({ type: "finish" })} disabled={busy}>
                <Square className="h-4 w-4 mr-1" /> Finalizar
              </Button>
            </>
          )}
          {summary.state === "paused" && (
            <>
              <Button onClick={() => log.mutate({ type: "resume" })} disabled={busy}>
                <Play className="h-4 w-4 mr-1" /> Continuar
              </Button>
              <Button variant="destructive" onClick={() => log.mutate({ type: "finish" })} disabled={busy}>
                <Square className="h-4 w-4 mr-1" /> Finalizar
              </Button>
            </>
          )}
          <Button variant="ghost" size="sm" onClick={() => setNoteOpen(true)} disabled={busy}>
            <Plus className="h-4 w-4 mr-1" /> Observação
          </Button>
        </div>

        {/* Indicadores */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Metric label="Tempo previsto" value={plannedMs ? fmtHoursShort(plannedMs) : "—"} />
          <Metric label="Tempo executado" value={fmtHoursShort(summary.netMs)} />
          <Metric label="Tempo parado" value={fmtHoursShort(summary.pausedMs)} tone="warning" />
          <Metric
            label="Horas trabalhadas"
            value={(summary.netMs / 3_600_000).toFixed(2).replace(".", ",")}
            tone="primary"
          />
        </div>

        {summary.startedAt && (
          <p className="text-[11px] text-muted-foreground text-center">
            Início: {fmtDateTime(summary.startedAt)}
            {summary.finishedAt ? ` · Término: ${fmtDateTime(summary.finishedAt)}` : ""}
            {` · Tempo total: ${fmtDuration(summary.totalMs)}`}
          </p>
        )}

        {/* Linha do tempo */}
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Linha do tempo</p>
          {isLoading ? (
            <p className="text-xs text-muted-foreground">Carregando…</p>
          ) : events.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhum registro ainda. Inicie a obra para começar o histórico.
            </p>
          ) : (
            <ol className="relative border-l border-border pl-4 space-y-2 max-h-72 overflow-y-auto">
              {events
                .slice()
                .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
                .map((ev) => {
                  const meta = eventMeta(ev.event_type);
                  return (
                    <li key={ev.id} className="text-sm">
                      <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-border" />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-xs">{fmtClock(ev.occurred_at)}</span>
                        <span className={`text-[11px] px-1.5 py-0.5 rounded font-semibold ${meta.className}`}>
                          {meta.icon}
                        </span>
                        <span className="text-xs">{describeEvent(ev)}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{fmtDateTime(ev.occurred_at)}</p>
                    </li>
                  );
                })}
            </ol>
          )}
        </div>
      </CardContent>

      {/* Motivo da pausa */}
      <Dialog open={pauseOpen} onOpenChange={setPauseOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Motivo da pausa</DialogTitle>
            <DialogDescription>Informe por que a obra está sendo pausada agora.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {PAUSE_REASONS.map((r) => (
              <Button
                key={r}
                variant={reason === r ? "default" : "outline"}
                size="sm"
                className="text-xs"
                onClick={() => setReason(r)}
              >
                {r}
              </Button>
            ))}
          </div>
          {reason === "Outro" && (
            <div className="space-y-1">
              <Label htmlFor="motivo">Descreva o motivo</Label>
              <Input
                id="motivo"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Ex.: retorno ao depósito"
                maxLength={120}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPauseOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={confirmPause} disabled={busy}>
              <Pause className="h-4 w-4 mr-1" /> Pausar obra
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Observação */}
      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nova observação</DialogTitle>
            <DialogDescription>Registrada na linha do tempo com data e hora.</DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex.: cliente solicitou ponto extra na cozinha"
            rows={4}
            maxLength={1000}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={!note.trim() || busy}
              onClick={() => {
                log.mutate({ type: "note", note: note.trim() });
                setNote("");
                setNoteOpen(false);
              }}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function StateBadge({ state, reason }: { state: string; reason: string | null }) {
  const map: Record<string, { label: string; cls: string }> = {
    idle: { label: "Não iniciada", cls: "bg-muted text-muted-foreground" },
    running: { label: "Em execução", cls: "bg-success/20 text-success" },
    paused: { label: `Pausada${reason ? ` — ${reason}` : ""}`, cls: "bg-warning/20 text-warning" },
    finished: { label: "Concluída", cls: "bg-primary/15 text-primary" },
  };
  const m = map[state] ?? map['idle']!;
  return <span className={`text-[11px] px-2 py-0.5 rounded font-semibold ${m.cls}`}>{m.label}</span>;
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "warning" | "primary";
}) {
  return (
    <div className="rounded-md border border-border p-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={`text-sm font-bold ${tone === "warning" ? "text-warning" : tone === "primary" ? "text-primary" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

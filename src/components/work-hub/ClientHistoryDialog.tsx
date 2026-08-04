import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { brl } from "@/lib/format";
import type { ClientHistory } from "@/lib/work-hub-central";

interface Props {
  history: ClientHistory | null;
  onClose: () => void;
}

/** Histórico do cliente: orçamentos, obras, valores contratados/recebidos e serviços. */
export function ClientHistoryDialog({ history, onClose }: Props) {
  return (
    <Dialog open={!!history} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico — {history?.clientName}</DialogTitle>
        </DialogHeader>

        {history && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Orçamentos" value={String(history.budgets)} />
              <Stat label="Obras executadas" value={String(history.projects)} />
              <Stat label="Contratado" value={brl(history.contracted)} />
              <Stat label="Recebido" value={brl(history.received)} />
              <Stat label="Saldo" value={brl(history.pending)} />
            </div>

            <div>
              <p className="text-xs font-bold text-muted-foreground mb-1.5">Serviços realizados</p>
              {history.services.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum serviço registrado ainda.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {history.services.map((s) => (
                    <li key={s} className="rounded-lg bg-muted/50 px-2.5 py-1.5">🔧 {s}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-bold tabular-nums">{value}</p>
    </div>
  );
}

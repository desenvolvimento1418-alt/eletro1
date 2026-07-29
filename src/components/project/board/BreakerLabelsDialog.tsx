import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tag, Printer } from "lucide-react";
import { Circuit } from "@/lib/circuit-calculator";

interface BreakerLabelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  circuits: Circuit[];
  projectName?: string;
  mainBreakerA?: number;
}

export function BreakerLabelsDialog({
  open,
  onOpenChange,
  circuits,
  projectName,
  mainBreakerA = 50,
}: BreakerLabelsDialogProps) {
  const handlePrint = () => {
    const content = document.getElementById("labels-print-area")?.innerHTML;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        `<html><head><title>Etiquetas do Quadro QDF</title><style>
          body { font-family: system-ui, sans-serif; padding: 1rem; color: #000; }
          .label-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
          .label-card { border: 2px solid #000; border-radius: 6px; padding: 6px; text-align: center; page-break-inside: avoid; }
          .code { font-size: 16px; font-weight: 900; background: #000; color: #fff; padding: 2px 6px; border-radius: 4px; display: inline-block; }
          .title { font-size: 11px; font-weight: bold; margin-top: 4px; }
          .spec { font-size: 9px; color: #333; margin-top: 2px; }
        </style></head><body>${content}</body></html>`
      );
      win.document.close();
      win.print();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" /> Etiquetas para Identificação da Tampa do Quadro (QDF)
          </DialogTitle>
          <DialogDescription className="text-xs">
            Imprima estas etiquetas padronizadas para colar no painel físico do cliente (Requisito NBR 5410 Item 6.5.4).
          </DialogDescription>
        </DialogHeader>

        <div id="labels-print-area" className="p-3 bg-slate-100 rounded-xl border space-y-4">
          <div className="text-center pb-2 border-b">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              TABELA DE ETIQUETAS DE CIRCUITOS — {projectName || "QUADRO QDF"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {/* Etiquetas fixas de entrada */}
            <div className="p-2.5 rounded-lg border-2 border-slate-900 bg-amber-400 text-slate-900 text-center space-y-1 shadow-xs">
              <span className="font-black text-sm px-2 py-0.5 rounded bg-slate-900 text-white">DJ</span>
              <div className="font-bold text-xs">DISJUNTOR GERAL</div>
              <div className="text-[10px] font-mono">{mainBreakerA}A DIN · Entrada</div>
            </div>

            <div className="p-2.5 rounded-lg border-2 border-slate-900 bg-sky-200 text-sky-950 text-center space-y-1 shadow-xs">
              <span className="font-black text-sm px-2 py-0.5 rounded bg-sky-800 text-white">IDR</span>
              <div className="font-bold text-xs">PROTEÇÃO DR (CHOQUES)</div>
              <div className="text-[10px] font-mono">Sensibilidade 30mA</div>
            </div>

            <div className="p-2.5 rounded-lg border-2 border-slate-900 bg-amber-200 text-amber-950 text-center space-y-1 shadow-xs">
              <span className="font-black text-sm px-2 py-0.5 rounded bg-amber-800 text-white">DPS</span>
              <div className="font-bold text-xs">PROTEÇÃO SURTOS / RAIOS</div>
              <div className="text-[10px] font-mono">Classe II 20kA</div>
            </div>

            {/* Etiquetas dos Circuitos do Projeto */}
            {circuits.map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-lg border-2 border-slate-800 bg-white text-slate-900 text-center space-y-1 shadow-xs hover:border-blue-500 transition"
              >
                <span className="font-black text-sm px-2.5 py-0.5 rounded bg-blue-600 text-white inline-block">
                  {c.code}
                </span>
                <div className="font-bold text-xs leading-tight truncate">{c.name}</div>
                <div className="text-[10px] font-mono text-slate-600">
                  {c.breakerA}A DIN · Cable {c.cableGauge}mm²
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handlePrint} className="font-bold">
            <Printer className="h-4 w-4 mr-1" /> Imprimir Folha de Etiquetas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
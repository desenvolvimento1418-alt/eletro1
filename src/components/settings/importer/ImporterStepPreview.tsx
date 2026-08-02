import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import { brl } from "@/lib/format";
import { ParsedRow } from "@/lib/price-table-import";

interface ImporterStepPreviewProps {
  fileName?: string;
  processedRows: ParsedRow[];
  createCount: number;
  updateCount: number;
  ignoreCount: number;
  onSetAllActions: (action: "create" | "update" | "ignore") => void;
  onToggleRowAction: (idx: number, action: "create" | "update" | "ignore") => void;
  onReconfigure: () => void;
  onBack: () => void;
  onOpenConfirm: () => void;
}

export function ImporterStepPreview({
  fileName,
  processedRows,
  createCount,
  updateCount,
  ignoreCount,
  onSetAllActions,
  onToggleRowAction,
  onReconfigure,
  onBack,
  onOpenConfirm,
}: ImporterStepPreviewProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <span>Pré-visualização da Importação ({fileName})</span>
          <Button variant="ghost" size="sm" onClick={onReconfigure}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" /> Reconfigurar Mapeamento
          </Button>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Cards com resumo de métricas */}
        <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          <div className="p-2.5 rounded-lg bg-muted border">
            <span className="text-muted-foreground block uppercase text-[10px]">Total Encontrado</span>
            <span className="text-lg font-bold">{processedRows.length}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200">
            <span className="block uppercase text-[10px]">Novos Itens</span>
            <span className="text-lg font-bold">{createCount}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200">
            <span className="block uppercase text-[10px]">Atualizações</span>
            <span className="text-lg font-bold">{updateCount}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border">
            <span className="block uppercase text-[10px]">Ignorados</span>
            <span className="text-lg font-bold">{ignoreCount}</span>
          </div>
        </div>

        {/* Controles de ações em lote */}
        <div className="flex items-center justify-between bg-muted/40 p-2.5 rounded-lg border text-xs flex-wrap gap-2">
          <span className="font-semibold text-foreground">Ações em Lote:</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onSetAllActions("update")}>
              Atualizar Todos Existentes
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onSetAllActions("create")}>
              Criar Todos como Novos
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onSetAllActions("ignore")}>
              Ignorar Duplicados
            </Button>
          </div>
        </div>

        {/* Tabela de pré-visualização */}
        <div className="overflow-x-auto border rounded-md max-h-80 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted border-b">
              <tr className="font-bold text-muted-foreground uppercase text-[11px]">
                <th className="py-2 px-3 text-left">Item / Descrição</th>
                <th className="py-2 px-2 text-center">Tipo</th>
                <th className="py-2 px-2 text-left">Categoria</th>
                <th className="py-2 px-3 text-right">Preço Calculado</th>
                <th className="py-2 px-3 text-right">Preço Atual</th>
                <th className="py-2 px-3 text-center w-32">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {processedRows.map((r, idx) => (
                <tr key={idx} className={r.action === "ignore" ? "opacity-40 bg-muted/10" : "hover:bg-muted/30"}>
                  <td className="py-2 px-3 font-medium truncate max-w-[200px]">{r.name}</td>
                  <td className="py-2 px-2 text-center">
                    <span className="px-1.5 py-0.5 rounded bg-secondary text-[10px] font-bold">
                      {r.kind === "material" ? "Material" : "Serviço"}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-muted-foreground">{r.category}</td>
                  <td className="py-2 px-3 text-right font-bold text-primary">{brl(r.calculatedPrice)}</td>
                  <td className="py-2 px-3 text-right text-muted-foreground">
                    {r.matchedPrevPrice !== undefined ? brl(r.matchedPrevPrice) : "—"}
                  </td>
                  <td className="py-2 px-3 text-center">
                    <Select
                      value={r.action}
                      onValueChange={(val: any) => onToggleRowAction(idx, val)}
                    >
                      <SelectTrigger className="h-7 text-[11px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="create">Criar Novo</SelectItem>
                        {r.matchedExistingId && <SelectItem value="update">Atualizar</SelectItem>}
                        <SelectItem value="ignore">Ignorar</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center pt-3 border-t">
          <Button variant="outline" onClick={onBack}>Voltar</Button>
          <Button
            onClick={onOpenConfirm}
            disabled={createCount === 0 && updateCount === 0}
            className="gap-1 font-bold shadow-md"
          >
            <CheckCircle2 className="h-4 w-4" /> Confirmar Importação ({createCount + updateCount} itens)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
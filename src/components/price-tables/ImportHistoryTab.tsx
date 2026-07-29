import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Undo2, Trash2 } from "lucide-react";
import { dateBR } from "@/lib/format";

export type ImportHistoryRecord = {
  id: string;
  fileName: string;
  date: string;
  totalRecords: number;
  createdCount: number;
  updatedCount: number;
  tableKind: string;
  insertedItemIds: { type: "material" | "service"; id: string }[];
  previousPrices: { type: "material" | "service"; id: string; prevPrice: number }[];
};

interface ImportHistoryTabProps {
  importHistory: ImportHistoryRecord[];
  onUndoImport: (record: ImportHistoryRecord) => void;
  onDeleteRecord: (id: string) => void;
}

export function ImportHistoryTab({
  importHistory,
  onUndoImport,
  onDeleteRecord,
}: ImportHistoryTabProps) {
  return (
    <div className="space-y-3 pt-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Histórico de Importações de Planilhas</span>
            <span className="text-xs text-muted-foreground font-normal">
              {importHistory.length} importação(ões)
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent>
          {importHistory.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              Nenhuma importação realizada ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {importHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-lg border bg-card flex items-center justify-between gap-3 text-xs flex-wrap"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-bold text-foreground flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span className="truncate">{rec.fileName}</span>
                    </div>
                    <div className="text-muted-foreground text-[11px]">
                      Data: {dateBR(rec.date)} · Registros: <b>{rec.totalRecords}</b> (
                      <span className="text-emerald-600 font-semibold">{rec.createdCount} novos</span>,{" "}
                      <span className="text-amber-600 font-semibold">{rec.updatedCount} atualizados</span>)
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (
                          confirm(
                            `Desfazer a importação de "${rec.fileName}"? Os preços anteriores serão restaurados e os novos itens excluídos.`
                          )
                        ) {
                          onUndoImport(rec);
                        }
                      }}
                      className="text-xs gap-1 hover:bg-amber-100 dark:hover:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-300"
                    >
                      <Undo2 className="h-3.5 w-3.5" /> Desfazer Importação
                    </Button>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteRecord(rec.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
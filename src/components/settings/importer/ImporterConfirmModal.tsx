import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface ImporterConfirmModalProps {
  createCount: number;
  updateCount: number;
  importing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ImporterConfirmModal({
  createCount,
  updateCount,
  importing,
  onCancel,
  onConfirm,
}: ImporterConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-2 border-warning/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 text-warning">
            <AlertTriangle className="h-5 w-5" /> ATENÇÃO — CONFIRMAR IMPORTAÇÃO
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <p>
            A importação irá realizar as seguintes alterações na sua tabela de preços:
          </p>
          <ul className="list-disc pl-4 space-y-1 font-semibold text-foreground">
            {createCount > 0 && <li><b>{createCount}</b> novos itens serão cadastrados no seu catálogo.</li>}
            {updateCount > 0 && <li><b>{updateCount}</b> preços existentes serão atualizados.</li>}
          </ul>
          <p className="text-muted-foreground text-[11px]">
            * Projetos já existentes manterão os preços congelados da época da criação. A alteração afeta apenas novos projetos e orçamentos.
          </p>

          <div className="flex gap-2 pt-3 justify-end">
            <Button variant="outline" size="sm" onClick={onCancel} disabled={importing}>
              Cancelar
            </Button>
            <Button size="sm" onClick={onConfirm} disabled={importing} className="font-bold">
              {importing ? "Importando..." : "Confirmar Importação"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
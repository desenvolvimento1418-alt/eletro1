import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
};

/** Confirmação de exclusão de lançamento financeiro com registro do motivo. */
export function DeleteMovementDialog({ open, title, description, onCancel, onConfirm }: Props) {
  const [reason, setReason] = useState("");

  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? "Excluir lançamento?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {description ?? "Esta ação remove o lançamento do financeiro. O motivo ficará registrado no histórico de alterações."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-1.5">
          <Label>Motivo da exclusão</Label>
          <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: lançamento duplicado ao finalizar a obra" />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setReason("")}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={reason.trim().length < 3}
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
            }}
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Botão simples reutilizável para abrir o diálogo. */
export function useDeleteReasonDialog() {
  const [target, setTarget] = useState<any>(null);
  return { target, setTarget, close: () => setTarget(null) } as const;
}

export { Button as _Button };

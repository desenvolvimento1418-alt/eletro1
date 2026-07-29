import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, MessageCircle, Mail, Link2, Ban, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  generateShareToken,
  revokeShareToken,
  buildShareUrl,
} from "@/lib/budget-share";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  budget: any;
}

export function BudgetShareDialog({ open, onOpenChange, budget }: Props) {
  const qc = useQueryClient();
  const [validity, setValidity] = useState<string>("");

  const currentToken: string | null = budget?.share_token ?? null;
  const revoked: boolean = !!budget?.token_revoked;
  const expiresAt: string | null = budget?.token_expires_at ?? null;
  const isExpired = expiresAt ? new Date(expiresAt) < new Date() : false;
  const activeLink = currentToken && !revoked && !isExpired ? buildShareUrl(currentToken) : null;

  const gen = useMutation({
    mutationFn: async () =>
      generateShareToken(budget.id, validity ? Number(validity) : null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", budget.id] });
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["budget-events", budget.id] });
      toast.success("Link gerado com sucesso!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const revoke = useMutation({
    mutationFn: async () => revokeShareToken(budget.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budget", budget.id] });
      qc.invalidateQueries({ queryKey: ["budget-events", budget.id] });
      toast.success("Link revogado.");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const copy = () => {
    if (!activeLink) return;
    navigator.clipboard.writeText(activeLink);
    toast.success("Link copiado!");
  };

  const message = `Olá${budget.clients?.name ? `, ${budget.clients.name}` : ""}!\nSeu orçamento *${budget.title}* está pronto para análise.\n\nAcesse o link para visualizar os detalhes e informar sua decisão (aprovar ou reprovar):\n${activeLink ?? ""}`;

  const whatsapp = () => {
    if (!activeLink) return;
    const phone =
      budget.clients?.whatsapp?.replace(/\D/g, "") ||
      budget.clients?.phone?.replace(/\D/g, "") ||
      "";
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const email = () => {
    if (!activeLink) return;
    const to = budget.clients?.email ?? "";
    const subject = `Orçamento: ${budget.title}`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" /> Link para o cliente
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {activeLink ? (
            <>
              <div>
                <Label>Link exclusivo</Label>
                <div className="flex gap-2">
                  <Input readOnly value={activeLink} className="font-mono text-xs" />
                  <Button variant="outline" size="icon" onClick={copy} title="Copiar">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                {expiresAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Válido até {new Date(expiresAt).toLocaleString("pt-BR")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={whatsapp}>
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </Button>
                <Button size="sm" variant="outline" onClick={email}>
                  <Mail className="h-4 w-4" /> E-mail
                </Button>
                <Button size="sm" variant="outline" onClick={copy}>
                  <Copy className="h-4 w-4" /> Copiar link
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => gen.mutate()}
                  disabled={gen.isPending}
                >
                  <RefreshCw className="h-4 w-4" /> Gerar novo link
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    if (confirm("Revogar este link? O cliente não poderá mais acessar.")) {
                      revoke.mutate();
                    }
                  }}
                  disabled={revoke.isPending}
                >
                  <Ban className="h-4 w-4" /> Revogar
                </Button>
              </div>
            </>
          ) : (
            <>
              {currentToken && (revoked || isExpired) && (
                <p className="text-sm text-warning">
                  O link anterior foi {revoked ? "revogado" : "expirado"}. Gere um novo abaixo.
                </p>
              )}
              <div>
                <Label>Validade (dias, opcional)</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Ex.: 15"
                  value={validity}
                  onChange={(e) => setValidity(e.target.value)}
                />
              </div>
              <Button
                onClick={() => gen.mutate()}
                disabled={gen.isPending}
                className="w-full"
              >
                🔗 {gen.isPending ? "Gerando…" : "Gerar link para o cliente"}
              </Button>
            </>
          )}

          <p className="text-xs text-muted-foreground border-t pt-3">
            O cliente acessa o orçamento pelo link, sem precisar criar conta, e
            aprova ou reprova. O status atualiza automaticamente no painel.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

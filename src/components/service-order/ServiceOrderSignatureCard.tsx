import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/budget/SignaturePad";
import { dateTimeBR } from "@/lib/format";
import { toast } from "sonner";
import { PenLine, RotateCcw } from "lucide-react";

interface Props {
  title: string;
  description: string;
  name: string | null;
  data: string | null;
  signedAt: string | null;
  defaultName?: string | null;
  disabled?: boolean;
  onSign: (name: string, signature: string) => Promise<void> | void;
  onClear: () => Promise<void> | void;
}

/** Bloco de assinatura digital (cliente ou responsável) da Ordem de Serviço. */
export function ServiceOrderSignatureCard({
  title,
  description,
  name,
  data,
  signedAt,
  defaultName,
  disabled,
  onSign,
  onClear,
}: Props) {
  const [signer, setSigner] = useState(defaultName ?? "");
  const [ink, setInk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (data) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>
            Assinado por <strong>{name}</strong>
            {signedAt ? ` em ${dateTimeBR(signedAt)}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <img src={data} alt={`Assinatura de ${name}`} className="h-24 rounded-md border bg-background p-2" />
          {!disabled && (
            <Button variant="ghost" size="sm" onClick={() => onClear()}>
              <RotateCcw className="mr-2 h-4 w-4" /> Refazer assinatura
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label>Nome completo</Label>
          <Input value={signer} onChange={(e) => setSigner(e.target.value)} placeholder="Quem está assinando" />
        </div>
        <SignaturePad onChange={setInk} />
        <Button
          className="w-full"
          disabled={busy || disabled}
          onClick={async () => {
            if (signer.trim().length < 3) return toast.error("Informe o nome de quem assina.");
            if (!ink) return toast.error("Faça a assinatura no quadro acima.");
            setBusy(true);
            try {
              await onSign(signer.trim(), ink);
            } finally {
              setBusy(false);
            }
          }}
        >
          <PenLine className="mr-2 h-4 w-4" /> Confirmar assinatura
        </Button>
      </CardContent>
    </Card>
  );
}

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ClipboardCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export function ConduitTab() {
  const [numWires, setNumWires] = useState<number>(3);
  const [wireGauge, setWireGauge] = useState<number>(2.5);

  const outerDiameter =
    wireGauge === 1.5 ? 3.0 : wireGauge === 2.5 ? 3.5 : wireGauge === 4 ? 4.2 : wireGauge === 6 ? 4.8 : 6.2;
  const wireArea = Math.PI * Math.pow(outerDiameter / 2, 2);
  const totalWireArea = wireArea * numWires;

  const maxOccRate = numWires === 1 ? 0.53 : numWires === 2 ? 0.31 : 0.4;

  let suggestedConduit = '1/2" (16mm)';
  let conduitOccPercent = 0;

  const conduits = [
    { label: '1/2" (16mm)', innerDiam: 15.8 },
    { label: '3/4" (20mm)', innerDiam: 20.9 },
    { label: '1" (25mm)', innerDiam: 26.6 },
    { label: '1.1/4" (32mm)', innerDiam: 35.0 },
  ];

  for (const cond of conduits) {
    const area = Math.PI * Math.pow(cond.innerDiam / 2, 2);
    const occ = totalWireArea / area;
    if (occ <= maxOccRate) {
      suggestedConduit = cond.label;
      conduitOccPercent = Math.round(occ * 100);
      break;
    }
  }

  const buildSummaryText = () => {
    let txt = `📐 *CÁLCULO DE ELETRODUTO / CONDUÍTE (NBR 5410)* 📐\n`;
    txt += `• Condutores no Eletroduto: ${numWires} condutor(es)\n`;
    txt += `• Bitola dos Cabos: ${wireGauge} mm²\n`;
    txt += `• Eletroduto Recomendado: *${suggestedConduit}*\n`;
    txt += `• Taxa de Ocupação Estimada: *${conduitOccPercent}%* (Máx. NBR: ${maxOccRate * 100}%)\n`;
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Cálculo do eletroduto copiado!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Taxa de Ocupação de Conduíte / Eletroduto</CardTitle>
        <CardDescription>NBR 5410: Máximo 40% de ocupação para 3 ou mais condutores</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <Label>Quantidade de condutores no mesmo eletroduto</Label>
            <Input
              type="number"
              min="1"
              max="20"
              value={numWires}
              onChange={(e) => setNumWires(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Bitola dos Condutores (mm²)</Label>
            <Select value={String(wireGauge)} onValueChange={(v) => setWireGauge(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1.5">1,5 mm²</SelectItem>
                <SelectItem value="2.5">2,5 mm²</SelectItem>
                <SelectItem value="4">4,0 mm²</SelectItem>
                <SelectItem value="6">6,0 mm²</SelectItem>
                <SelectItem value="10">10,0 mm²</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-secondary space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div>
              <div className="text-xs uppercase text-muted-foreground">Eletroduto Recomendado</div>
              <div className="text-2xl font-bold text-primary">{suggestedConduit}</div>
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground">Taxa de Ocupação Estimada</div>
              <div className="text-lg font-semibold">
                {conduitOccPercent}%{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (Máx. permitido: {maxOccRate * 100}%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={copyText} className="flex-1 text-xs">
              <ClipboardCheck className="h-3.5 w-3.5" /> Copiar
            </Button>
            <Button size="sm" onClick={sendWhatsapp} className="flex-1 text-xs">
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
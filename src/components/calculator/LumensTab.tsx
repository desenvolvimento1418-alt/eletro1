import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Lightbulb, ClipboardCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export function LumensTab() {
  const [roomArea, setRoomArea] = useState<number>(16);
  const [targetLux, setTargetLux] = useState<number>(300);
  const [lumensPerLamp, setLumensPerLamp] = useState<number>(1600);

  const totalLumensNeeded = (targetLux * roomArea) / (0.5 * 0.8);
  const lampsCount = Math.ceil(totalLumensNeeded / lumensPerLamp);

  const buildSummaryText = () => {
    let txt = `💡 *DIMENSIONAMENTO DE ILUMINÂNCIA (NBR 8995)* 💡\n`;
    txt += `• Área do Ambiente: ${roomArea} m²\n`;
    txt += `• Iluminância Alvo: ${targetLux} Lux\n`;
    txt += `• Fluxo por Lâmpada/Painel: ${lumensPerLamp} lm\n\n`;
    txt += `*RESULTADO:*\n`;
    txt += `• Fluxo Luminoso Total: *${Math.round(totalLumensNeeded)} lm*\n`;
    txt += `• Quantidade Recomendada: *${lampsCount} unidade(s)*\n`;
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Cálculo de iluminação copiado!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-accent" /> Dimensionamento de Iluminância (NBR 8995)
        </CardTitle>
        <CardDescription>Estimativa de quantidade de luminárias/lâmpadas LED por ambiente</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <Label>Área do Ambiente (m²)</Label>
            <Input
              type="number"
              min="1"
              value={roomArea}
              onChange={(e) => setRoomArea(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>Nível de Iluminância Desejado (Lux)</Label>
            <Input
              type="number"
              min="50"
              step="50"
              value={targetLux}
              onChange={(e) => setTargetLux(Number(e.target.value))}
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[
                { label: "Dormitório (150 Lux)", lx: 150 },
                { label: "Sala / Cozinha (300 Lux)", lx: 300 },
                { label: "Escritório / Leitura (500 Lux)", lx: 500 },
                { label: "Oficina (750 Lux)", lx: 750 },
              ].map((pre) => (
                <button
                  key={pre.label}
                  type="button"
                  onClick={() => setTargetLux(pre.lx)}
                  className="text-xs px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground cursor-pointer"
                >
                  {pre.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Fluxo Luminoso da Lâmpada/Painel (Lúmens - lm)</Label>
            <Input
              type="number"
              step="100"
              value={lumensPerLamp}
              onChange={(e) => setLumensPerLamp(Number(e.target.value))}
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[
                { label: "Spot LED 5W (~400 lm)", lm: 400 },
                { label: "Bulbo LED 9W (~800 lm)", lm: 800 },
                { label: "Painel 18W (~1400 lm)", lm: 1400 },
                { label: "Painel 24W (~2000 lm)", lm: 2000 },
              ].map((pre) => (
                <button
                  key={pre.label}
                  type="button"
                  onClick={() => setLumensPerLamp(pre.lm)}
                  className="text-xs px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground cursor-pointer"
                >
                  {pre.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <div className="text-xs uppercase text-muted-foreground">Fluxo Luminoso Total Necessário</div>
              <div className="text-xl font-bold text-foreground">{Math.round(totalLumensNeeded)} lm</div>
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground">Quantidade Recomendada de Lâmpadas</div>
              <div className="text-3xl font-bold text-primary">{lampsCount} unidade(s)</div>
            </div>
            <div className="text-xs text-muted-foreground">
              *Cálculo considera fator de utilização médio de 0,5 e fator de manutenção de 0,8.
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
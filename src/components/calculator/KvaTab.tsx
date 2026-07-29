import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Activity, ClipboardCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export function KvaTab() {
  const [kvaVoltage, setKvaVoltage] = useState<number>(220);
  const [totalKw, setTotalKw] = useState<number>(15);
  const [kvaPf, setKvaPf] = useState<number>(0.92);
  const [phaseType, setPhaseType] = useState<"monofasico" | "bifasico" | "trifasico">("trifasico");

  const dinBreakers = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100];

  const kvaTotal = totalKw / kvaPf;
  let lineCurrent = 0;
  if (phaseType === "trifasico") {
    lineCurrent = (totalKw * 1000) / (Math.sqrt(3) * kvaVoltage * kvaPf);
  } else if (phaseType === "bifasico") {
    lineCurrent = (totalKw * 1000) / (kvaVoltage * kvaPf);
  } else {
    lineCurrent = (totalKw * 1000) / (127 * kvaPf);
  }
  const mainEntranceBreaker = dinBreakers.find((b) => b >= lineCurrent) || 100;

  const buildSummaryText = () => {
    let txt = `⚡ *CÁLCULO DE POTÊNCIA kVA & DISJUNTOR GERAL* ⚡\n`;
    txt += `• Tipo de Entrada: ${phaseType.toUpperCase()} (${kvaVoltage}V)\n`;
    txt += `• Potência Ativa Total: ${totalKw} kW (cos φ: ${kvaPf})\n`;
    txt += `• Potência Aparente (kVA): *${kvaTotal.toFixed(2)} kVA*\n`;
    txt += `• Corrente de Linha por Fase: *${lineCurrent.toFixed(1)} A*\n`;
    txt += `• Disjuntor Geral Recomendado: *${mainEntranceBreaker} A DIN*\n`;
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Cálculo kVA copiado!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" /> Carga em kVA & Disjuntor do Padrão de Entrada
        </CardTitle>
        <CardDescription>Cálculo de potência aparente (kVA) e corrente de linha trifásica/bifásica</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <Label>Tipo de Fornecimento / Entrada</Label>
            <Select value={phaseType} onValueChange={(v: any) => setPhaseType(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trifasico">Trifásico</SelectItem>
                <SelectItem value="bifasico">Bifásico</SelectItem>
                <SelectItem value="monofasico">Monofásico</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Potência Ativa Total Instalada (kW)</Label>
            <Input
              type="number"
              step="0.5"
              value={totalKw}
              onChange={(e) => setTotalKw(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tensão de Linha (V)</Label>
              <Select value={String(kvaVoltage)} onValueChange={(v) => setKvaVoltage(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="220">220 V</SelectItem>
                  <SelectItem value="380">380 V</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Fator de Potência Média</Label>
              <Input
                type="number"
                step="0.01"
                min="0.5"
                max="1.0"
                value={kvaPf}
                onChange={(e) => setKvaPf(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-secondary space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Potência Aparente (kVA):</span>
              <span className="text-xl font-bold text-foreground">{kvaTotal.toFixed(2)} kVA</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Corrente de Linha por Fase:</span>
              <span className="text-xl font-bold text-primary">{lineCurrent.toFixed(1)} A</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Disjuntor Geral Recomendado:</span>
              <span className="text-xl font-bold text-foreground">{mainEntranceBreaker} A</span>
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
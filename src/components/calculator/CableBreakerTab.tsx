import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Zap, ShieldAlert, CheckCircle2, Sliders, ClipboardCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const AMPACITY_TABLE_PVC: Record<number, number> = {
  1.5: 17.5,
  2.5: 24.0,
  4.0: 32.0,
  6.0: 41.0,
  10.0: 57.0,
  16.0: 76.0,
  25.0: 101.0,
  35.0: 125.0,
  50.0: 151.0,
  70.0: 192.0,
};

const AMPACITY_TABLE_EPR: Record<number, number> = {
  1.5: 22.0,
  2.5: 30.0,
  4.0: 40.0,
  6.0: 51.0,
  10.0: 70.0,
  16.0: 94.0,
  25.0: 124.0,
  35.0: 154.0,
  50.0: 187.0,
  70.0: 236.0,
};

const GROUPING_FACTORS: Record<number, number> = {
  1: 1.0,
  2: 0.8,
  3: 0.7,
  4: 0.65,
  5: 0.6,
  6: 0.57,
};

const TEMP_FACTORS_PVC: Record<number, number> = {
  25: 1.06,
  30: 1.0,
  35: 0.94,
  40: 0.87,
  45: 0.79,
  50: 0.71,
};

const GAUGES = [1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0, 50.0, 70.0];
const DIN_BREAKERS = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125];

export function CableBreakerTab() {
  const [power, setPower] = useState<number>(5500);
  const [voltage, setVoltage] = useState<number>(220);
  const [pf, setPf] = useState<number>(0.92);
  const [distance, setDistance] = useState<number>(25);
  const [insulation, setInsulation] = useState<"pvc" | "epr">("pvc");
  const [groupedCircuits, setGroupedCircuits] = useState<number>(1);
  const [ambientTemp, setAmbientTemp] = useState<number>(30);
  const [circuitType, setType] = useState<"iluminacao" | "tomada" | "motor">("tomada");

  // 1. Corrente de Projeto Nominal (Ib)
  const ib = power / (voltage * pf);

  // 2. Fatores de Correção NBR 5410
  const fca = GROUPING_FACTORS[groupedCircuits] || 0.57;
  const fct = TEMP_FACTORS_PVC[ambientTemp] || 1.0;
  const fCorrection = fca * fct;

  const ibCorrected = ib / fCorrection;
  const minGaugeNbr = circuitType === "iluminacao" ? 1.5 : 2.5;

  const ampacityMap = insulation === "epr" ? AMPACITY_TABLE_EPR : AMPACITY_TABLE_PVC;
  
  let chosenGauge =
    GAUGES.find(
      (g) => g >= minGaugeNbr && (ampacityMap[g] || 0) >= ibCorrected
    ) || 70.0;

  let iz = ampacityMap[chosenGauge] || 192.0;

  const izCorrected = iz * fCorrection;
  let suggestedBreaker = DIN_BREAKERS.find((b) => b >= ib) || 125;

  if (suggestedBreaker > izCorrected) {
    const safeGauge = GAUGES.find(
      (g) =>
        g >= chosenGauge &&
        (ampacityMap[g] || 0) * fCorrection >= suggestedBreaker
    );
    if (safeGauge) {
      chosenGauge = safeGauge;
      iz = ampacityMap[chosenGauge] || 192.0;
    }
  }

  const vDropVolts = (2 * distance * ib) / (56 * chosenGauge);
  const vDropPercent = (vDropVolts / voltage) * 100;

  let dropWarning = false;
  let finalGauge = chosenGauge;
  if (vDropPercent > 4.0) {
    dropWarning = true;
    const higherGauge = GAUGES.find((g) => {
      const drop = ((2 * distance * ib) / (56 * g) / voltage) * 100;
      return g > chosenGauge && drop <= 4.0;
    });
    if (higherGauge) {
      finalGauge = higherGauge;
    }
  }

  const finalIz = ampacityMap[finalGauge] || 192.0;
  const finalVDropVolts = (2 * distance * ib) / (56 * finalGauge);
  const finalVDropPercent = (finalVDropVolts / voltage) * 100;

  const buildSummaryText = () => {
    let txt = `⚡ MEMÓRIA DE CÁLCULO DE CONDUTOR E DISJUNTOR (NBR 5410) ⚡\n`;
    txt += `• Carga: ${power}W em ${voltage}V (cos phi: ${pf})\n`;
    txt += `• Aplicação: ${circuitType === "iluminacao" ? "Iluminação" : circuitType === "tomada" ? "Tomadas / Força" : "Motor"}\n`;
    txt += `• Distância: ${distance}m | Isolação: ${insulation.toUpperCase()} 70°C\n`;
    txt += `• Fatores Correção: FCA=${fca} (${groupedCircuits} circ.) | FCT=${fct} (${ambientTemp}°C)\n\n`;
    txt += `RESULTADO DO DIMENSIONAMENTO:\n`;
    txt += `• Corrente do Circuito (Ib): ${ib.toFixed(2)} A\n`;
    txt += `• Bitola do Cabo Mínima: ${finalGauge} mm² (Capacidade Iz: ${finalIz}A)\n`;
    txt += `• Disjuntor DIN Sugerido: ${suggestedBreaker} A\n`;
    txt += `• Queda de Tensão (Delta V): ${finalVDropPercent.toFixed(2)}% (${finalVDropVolts.toFixed(2)}V)\n`;
    txt += `\nVerificação NBR 5410: Ib (${ib.toFixed(1)}A) <= In (${suggestedBreaker}A) <= Iz (${(finalIz * fCorrection).toFixed(1)}A)`;
    return txt;
  };

  const copyText = () => {
    navigator.clipboard.writeText(buildSummaryText());
    toast.success("Memória de cálculo copiada!");
  };

  const sendWhatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummaryText())}`, "_blank");
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sliders className="h-5 w-5 text-primary" /> Parâmetros de Dimensionamento NBR 5410
          </CardTitle>
          <CardDescription>
            Informe as especificações da carga e condições de instalação
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div>
            <Label className="text-xs">Aplicação do Circuito</Label>
            <Select value={circuitType} onValueChange={(v: any) => setType(v)}>
              <SelectTrigger className="h-8 text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="iluminacao">Exclusivo Iluminação (Mínimo 1,5 mm²)</SelectItem>
                <SelectItem value="tomada">Tomadas Gerais / Força (Mínimo 2,5 mm²)</SelectItem>
                <SelectItem value="motor">Motor / Carga Indutiva (Aumentar tolerância)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Potência Ativa da Carga (Watts)</Label>
            <Input
              type="number"
              step="100"
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
              className="h-8 text-xs mt-1"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[
                { label: "Chuveiro 5.5kW", w: 5500 },
                { label: "Chuveiro 7.5kW", w: 7500 },
                { label: "Ar 12000 BTU (1.4kW)", w: 1400 },
                { label: "Tomada 1.0kW", w: 1000 },
              ].map((pre) => (
                <button
                  key={pre.label}
                  type="button"
                  onClick={() => setPower(pre.w)}
                  className="text-[10px] px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground cursor-pointer font-medium"
                >
                  {pre.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Tensão (V)</Label>
              <Select value={String(voltage)} onValueChange={(v) => setVoltage(Number(v))}>
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="127">127 V</SelectItem>
                  <SelectItem value="220">220 V</SelectItem>
                  <SelectItem value="380">380 V</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Fator de Potência (cos φ)</Label>
              <Input
                type="number"
                step="0.01"
                min="0.5"
                max="1.0"
                value={pf}
                onChange={(e) => setPf(Number(e.target.value))}
                className="h-8 text-xs mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Distância da Fonte (m)</Label>
              <Input
                type="number"
                min="1"
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="h-8 text-xs mt-1"
              />
            </div>

            <div>
              <Label className="text-xs">Isolação do Condutor</Label>
              <Select value={insulation} onValueChange={(v: any) => setInsulation(v)}>
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pvc">PVC 70°C (Flexível Comum)</SelectItem>
                  <SelectItem value="epr">EPR / XLPE 90°C (Alta Temp.)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            <div>
              <Label className="text-xs">Circuitos no Mesmo Eletroduto</Label>
              <Select
                value={String(groupedCircuits)}
                onValueChange={(v) => setGroupedCircuits(Number(v))}
              >
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Circuito (FCA = 1.00)</SelectItem>
                  <SelectItem value="2">2 Circuitos (FCA = 0.80)</SelectItem>
                  <SelectItem value="3">3 Circuitos (FCA = 0.70)</SelectItem>
                  <SelectItem value="4">4 Circuitos (FCA = 0.65)</SelectItem>
                  <SelectItem value="5">5 Circuitos (FCA = 0.60)</SelectItem>
                  <SelectItem value="6">6+ Circuitos (FCA = 0.57)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Temperatura Ambiente (°C)</Label>
              <Select
                value={String(ambientTemp)}
                onValueChange={(v) => setAmbientTemp(Number(v))}
              >
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25 °C (FCT = 1.06)</SelectItem>
                  <SelectItem value="30">30 °C (FCT = 1.00 - Padrão)</SelectItem>
                  <SelectItem value="35">35 °C (FCT = 0.94)</SelectItem>
                  <SelectItem value="40">40 °C (FCT = 0.87)</SelectItem>
                  <SelectItem value="45">45 °C (FCT = 0.79)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20 flex flex-col justify-between">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-primary">
            <Zap className="h-5 w-5 fill-primary" /> Memória de Cálculo e Recomendação
          </CardTitle>
          <CardDescription className="text-xs">
            Verificação do critério Ib menor/igual a In menor/igual a Iz e limite de queda de tensão (NBR 5410)
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-xs flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Corrente Nominal de Projeto (Ib):</span>
              <span className="text-lg font-black text-foreground">{ib.toFixed(2)} A</span>
            </div>

            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Fator de Correção Combinado (FCA x FCT):</span>
              <span className="font-mono font-bold text-foreground">
                {fCorrection.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Corrente Corrigida Requerida:</span>
              <span className="text-base font-extrabold text-foreground">{ibCorrected.toFixed(1)} A</span>
            </div>

            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Bitola Mínima Recomendada:</span>
              <span className="text-2xl font-black text-primary">{finalGauge} mm²</span>
            </div>

            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Capacidade do Cabo (Iz no método B1):</span>
              <span className="font-mono font-bold text-foreground">{finalIz} A (corrigida: {(finalIz * fCorrection).toFixed(1)}A)</span>
            </div>

            <div className="flex justify-between items-center border-b pb-1.5">
              <span className="text-muted-foreground">Disjuntor DIN Sugerido (In):</span>
              <span className="text-xl font-extrabold text-foreground">{suggestedBreaker} A</span>
            </div>

            <div className="flex justify-between items-center pb-1">
              <span className="text-muted-foreground">Queda de Tensão Estimada (Delta V):</span>
              <span
                className={`text-base font-extrabold ${
                  finalVDropPercent > 4.0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {finalVDropPercent.toFixed(2)}% ({finalVDropVolts.toFixed(2)} V)
              </span>
            </div>
          </div>

          {dropWarning && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <b>Ajuste de Queda de Tensão:</b> A bitola original ({chosenGauge} mm²) ultrapassaria 4% de queda. Aumentamos automaticamente para <b>{finalGauge} mm²</b> para manter a segurança do circuito.
              </div>
            </div>
          )}

          {!dropWarning && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-[11px] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Dimensionamento aprovado em todas as verificações da NBR 5410.</span>
            </div>
          )}

          <div className="flex gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={copyText} className="flex-1 text-xs">
              <ClipboardCheck className="h-3.5 w-3.5" /> Copiar Memória
            </Button>
            <Button size="sm" onClick={sendWhatsapp} className="flex-1 text-xs">
              <MessageCircle className="h-3.5 w-3.5" /> Enviar WhatsApp
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
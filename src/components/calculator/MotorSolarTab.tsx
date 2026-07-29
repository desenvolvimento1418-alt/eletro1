import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cpu, SunMedium, Zap } from "lucide-react";

export function MotorSolarTab() {
  // Motores
  const [powerCv, setPowerCv] = useState<number>(2); // CV/HP
  const [motorVoltage, setMotorVoltage] = useState<number>(220);
  const [motorType, setMotorType] = useState<"monofasico" | "trifasico">("monofasico");
  const [efficiency, setEfficiency] = useState<number>(0.82); // Rendimento η
  const [pfMotor, setPfMotor] = useState<number>(0.84); // cos φ

  // Conversão CV em Watts (1 CV ≈ 735.5 W, 1 HP ≈ 746 W)
  const powerW = powerCv * 735.5;
  let motorCurrentA = 0;
  if (motorType === "trifasico") {
    motorCurrentA = powerW / (Math.sqrt(3) * motorVoltage * pfMotor * efficiency);
  } else {
    motorCurrentA = powerW / (motorVoltage * pfMotor * efficiency);
  }

  const startingCurrentA = motorCurrentA * 6.5; // Ip/In típico
  const thermalRelayMin = motorCurrentA * 0.9;
  const thermalRelayMax = motorCurrentA * 1.15;
  const recommendedContactorA = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95].find((c) => c >= motorCurrentA * 1.25) || 95;

  // Solar
  const [monthlyKwh, setMonthlyKwh] = useState<number>(450);
  const [sunHours, setSunHours] = useState<number>(4.8); // Média Brasil HSP

  const targetPowerKwp = monthlyKwh / (30 * sunHours * 0.80); // 80% eficiência do sistema
  const panelCount450w = Math.ceil((targetPowerKwp * 1000) / 450);
  const estAreaM2 = Math.ceil(panelCount450w * 2.2); // ~2.2m² por painel

  return (
    <div className="space-y-4">
      {/* Calculadora de Motores */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" /> Dimensionamento de Motores & Bombas Elétricas
          </CardTitle>

          <CardDescription>
            Cálculo de corrente nominal (In), estimativa de pico de partida (Ip), contator AC-3 e relé térmico
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <Label>Potência do Motor (CV / HP)</Label>
              <Input
                type="number"
                step="0.25"
                min="0.25"
                value={powerCv}
                onChange={(e) => setPowerCv(Number(e.target.value))}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {[0.5, 1, 2, 3, 5, 7.5, 10].map((cv) => (
                  <button
                    key={cv}
                    type="button"
                    onClick={() => setPowerCv(cv)}
                    className="text-xs px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground"
                  >
                    {cv} CV
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tipo de Alimentação</Label>
                <Select value={motorType} onValueChange={(v: any) => setMotorType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monofasico">Monofásico / Bifásico</SelectItem>
                    <SelectItem value="trifasico">Trifásico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tensão (V)</Label>
                <Select value={String(motorVoltage)} onValueChange={(v) => setMotorVoltage(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="127">127 V</SelectItem>
                    <SelectItem value="220">220 V</SelectItem>
                    <SelectItem value="380">380 V</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Rendimento (η)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.5"
                  max="0.98"
                  value={efficiency}
                  onChange={(e) => setEfficiency(Number(e.target.value))}
                />
              </div>
              <div>
                <Label>Fator de Potência (cos φ)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.5"
                  max="1.0"
                  value={pfMotor}
                  onChange={(e) => setPfMotor(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-3 flex flex-col justify-center">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Potência Útil (kW):</span>
              <span className="text-base font-bold text-foreground">{(powerW / 1000).toFixed(2)} kW</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Corrente Nominal (In):</span>
              <span className="text-xl font-bold text-primary">{motorCurrentA.toFixed(2)} A</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Pico de Partida Estimado (Ip ≈ 6.5x):</span>
              <span className="text-base font-semibold text-destructive">{startingCurrentA.toFixed(1)} A</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-sm text-muted-foreground">Contator Recomendado (AC-3):</span>
              <span className="text-base font-bold text-foreground">Mín. {recommendedContactorA} A</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Ajuste do Relé Térmico:</span>
              <span className="text-sm font-semibold text-foreground">
                {thermalRelayMin.toFixed(1)}A a {thermalRelayMax.toFixed(1)}A
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Estimativa Fotovoltaica Sol */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <SunMedium className="h-5 w-5 text-amber-500" /> Estimativa Rápida para Gerador Solar Fotovoltaico
          </CardTitle>
          <CardDescription>
            Dimensionamento preliminar de potência pico (kWp), quantidade de módulos e área de telhado
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <Label>Consumo Médio Mensal da Conta (kWh/mês)</Label>
              <Input
                type="number"
                step="50"
                min="50"
                value={monthlyKwh}
                onChange={(e) => setMonthlyKwh(Number(e.target.value))}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {[250, 450, 700, 1000, 1500].map((kwh) => (
                  <button
                    key={kwh}
                    type="button"
                    onClick={() => setMonthlyKwh(kwh)}
                    className="text-xs px-2 py-0.5 rounded bg-secondary hover:bg-accent hover:text-accent-foreground"
                  >
                    {kwh} kWh
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Horas de Sol Pleno Diárias (HSP Média da Região)</Label>
              <Input
                type="number"
                step="0.1"
                min="3.0"
                max="7.0"
                value={sunHours}
                onChange={(e) => setSunHours(Number(e.target.value))}
              />
              <span className="text-[11px] text-muted-foreground block mt-1">
                *Média brasileira: 4.5 a 5.2 kWh/m²/dia.
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-secondary space-y-3 flex flex-col justify-center text-sm">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Potência Gerador (kWp):</span>
              <span className="text-lg font-bold text-amber-600">{targetPowerKwp.toFixed(2)} kWp</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Módulos de ~450W:</span>
              <span className="text-xl font-bold text-foreground">{panelCount450w} painéis</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Área Útil de Telhado Estimada:</span>
              <span className="text-base font-semibold text-foreground">~{estAreaM2} m²</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Cabo Solar Recomendado (String CC):</span>
              <span className="text-base font-bold text-primary">6,0 mm² Solar 1.8kV</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
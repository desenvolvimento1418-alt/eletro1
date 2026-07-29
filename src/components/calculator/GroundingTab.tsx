import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldAlert, ShieldCheck, Zap } from "lucide-react";

const SOIL_TYPES = [
  { value: "umida", label: "Terra vegetal / Argila úmida (50 Ω.m)", res: 50 },
  { value: "media", label: "Solo argiloso comum (100 Ω.m)", res: 100 },
  { value: "seca", label: "Solo arenoso / seco (300 Ω.m)", res: 300 },
  { value: "rochoso", label: "Solo rochoso / pedregoso (1000 Ω.m)", res: 1000 },
];

export function GroundingTab() {
  const [soilResistivity, setSoilResistivity] = useState<number>(100);
  const [targetResistance, setTargetResistance] = useState<number>(10); // NBR 5410 recomenda <= 10 ohms
  const [rodLength, setRodLength] = useState<number>(2.4); // 2.4 metros (3/4")

  // Cálculo de resistência estimada de 1 haste: R ≈ ρ / (2 * π * L) * ln(4L / d)
  const rodDiameter = 0.015; // 15mm
  const rSingleRod =
    (soilResistivity / (2 * Math.PI * rodLength)) * Math.log((4 * rodLength) / rodDiameter);

  // Quantidade estimada de hastes em paralelo (com fator de eficiência de malha ~0.85)
  const estimatedRods = Math.max(1, Math.ceil((rSingleRod / targetResistance) * 1.15));
  const finalEstimatedResistance = rSingleRod / (estimatedRods * 0.85);

  // DPS Selection
  const [exposureLevel, setExposureLevel] = useState<"urbana" | "rural" | "isolerau">("urbana");
  const [powerPhase, setPowerPhase] = useState<"monofasico" | "bifasico" | "trifasico">("monofasico");

  let recommendedDpsClass = "Classe II";
  let recommendedKa = "20 kA";
  let dpsQty = powerPhase === "trifasico" ? 4 : powerPhase === "bifasico" ? 3 : 2;

  if (exposureLevel === "rural" || exposureLevel === "isolerau") {
    recommendedDpsClass = "Classe I + II";
    recommendedKa = "45 kA / 12.5kA (Iimp)";
  }

  return (
    <div className="space-y-4">
      {/* 1. Dimensionamento do Aterramento */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-5 w-5 text-emerald-600" /> Dimensionamento de Hastes de Aterramento (PE)
          </CardTitle>
          <CardDescription>
            Estimativa de quantidade de hastes em paralelo para atingir resistência menor que 10 Ω (NBR 5410)
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <Label>Tipo de Solo do Local</Label>
              <Select
                value={String(soilResistivity)}
                onValueChange={(v) => setSoilResistivity(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOIL_TYPES.map((s) => (
                    <SelectItem key={s.value} value={String(s.res)}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Resistência Alvo (Ω)</Label>
                <Input
                  type="number"
                  value={targetResistance}
                  onChange={(e) => setTargetResistance(Number(e.target.value))}
                />
              </div>

              <div>
                <Label>Comprimento Haste (m)</Label>
                <Select
                  value={String(rodLength)}
                  onValueChange={(v) => setRodLength(Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1.5">1.50 m (5/8")</SelectItem>
                    <SelectItem value="2.0">2.00 m (5/8")</SelectItem>
                    <SelectItem value="2.4">2.40 m (3/4" Padrão)</SelectItem>
                    <SelectItem value="3.0">3.00 m (3/4")</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3 flex flex-col justify-center text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Resistência de 1 Haste Isolada:</span>
              <span className="text-base font-bold text-foreground">{rSingleRod.toFixed(1)} Ω</span>
            </div>

            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Hastes Recomendadas (Cobreadas 2.40m):</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {estimatedRods} haste(s)
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Resistência Estimada da Malha:</span>
              <span className="text-base font-bold text-foreground">
                ~{finalEstimatedResistance.toFixed(1)} Ω
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Seleção de DPS */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" /> Guia & Seleção de DPS (Dispositivo de Proteção contra Surtos)
          </CardTitle>
          <CardDescription>
            NBR 5410 Item 6.3.5 — Proteção contra descargas atmosféricas e surtos de manobra da rede
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <Label>Exposição do Imóvel / Região</Label>
              <Select
                value={exposureLevel}
                onValueChange={(v: any) => setExposureLevel(v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urbana">Zona Urbana com Edificações Próximas</SelectItem>
                  <SelectItem value="rural">Zona Rural / Casa Isolada / Rede Aérea</SelectItem>
                  <SelectItem value="isolerau">Local com Pára-Raios SPDA Existente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Rede de Alimentação</Label>
              <Select value={powerPhase} onValueChange={(v: any) => setPowerPhase(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monofasico">Monofásico (1 Fases + Neutro)</SelectItem>
                  <SelectItem value="bifasico">Bifásico (2 Fases + Neutro)</SelectItem>
                  <SelectItem value="trifasico">Trifásico (3 Fases + Neutro)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-3 flex flex-col justify-center text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Classe do DPS Recomendada:</span>
              <span className="text-base font-bold text-primary">{recommendedDpsClass}</span>
            </div>

            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-muted-foreground">Capacidade de Descarga (Imax / Iimp):</span>
              <span className="text-base font-bold text-foreground">{recommendedKa}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Quantidade de Módulos DPS no Quadro:</span>
              <span className="text-lg font-black text-foreground">{dpsQty} unidades</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
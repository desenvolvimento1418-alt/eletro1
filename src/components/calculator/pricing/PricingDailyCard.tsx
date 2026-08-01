import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CalendarDays } from "lucide-react";
import { brl } from "@/lib/format";

export function PricingDailyCard({ recommendedHour }: { recommendedHour: number }) {
  const [useAuto, setUseAuto] = useState(true);
  const [manualHour, setManualHour] = useState<number>(70);
  const [hoursPerDay, setHoursPerDay] = useState<number>(8);
  const [days, setDays] = useState<number>(1);

  const hour = useAuto ? recommendedHour : manualHour;
  const daily = hour * hoursPerDay;
  const total = daily * days;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" /> Cálculo de Diária
          </CardTitle>
          <CardDescription>Use sua hora técnica calculada ou informe um valor manual</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={useAuto ? "default" : "outline"}
              onClick={() => setUseAuto(true)}
              className="flex-1"
            >
              Usar hora calculada ({brl(recommendedHour)})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!useAuto ? "default" : "outline"}
              onClick={() => setUseAuto(false)}
              className="flex-1"
            >
              Informar valor da hora
            </Button>
          </div>

          {!useAuto && (
            <div>
              <Label>Valor da hora técnica (R$)</Label>
              <Input
                type="number"
                step="5"
                value={manualHour}
                onChange={(e) => setManualHour(Number(e.target.value))}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Horas por dia</Label>
              <Input
                type="number"
                min="1"
                max="16"
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Quantidade de dias</Label>
              <Input
                type="number"
                min="1"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="text-base">Resultado</CardTitle>
          <CardDescription>Valor da diária e do período informado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded-lg bg-background border">
            <span className="text-xs text-muted-foreground uppercase block">Valor da diária</span>
            <span className="text-3xl font-bold text-primary">{brl(daily)}</span>
            <span className="text-xs text-muted-foreground block mt-1">
              {brl(hour)} / hora × {hoursPerDay}h
            </span>
          </div>
          <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
            <div>
              <span className="text-xs text-muted-foreground uppercase block">
                Total de {days} dia(s)
              </span>
              <span className="text-xl font-bold">{brl(total)}</span>
            </div>
            <span className="text-xs text-muted-foreground">{days * hoursPerDay}h no total</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

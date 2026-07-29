import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign, Clock, Wrench, ShieldAlert } from "lucide-react";
import { brl } from "@/lib/format";

export function HourlyRateTab() {
  const [desiredSalary, setDesiredSalary] = useState<number>(4500);
  const [transportCost, setTransportCost] = useState<number>(600);
  const [toolsCost, setToolsCost] = useState<number>(200);
  const [taxesCost, setTaxesCost] = useState<number>(75); // MEI
  const [otherExpenses, setOtherExpenses] = useState<number>(300);

  const [daysPerMonth, setDaysPerMonth] = useState<number>(20);
  const [hoursPerDay, setHoursPerDay] = useState<number>(8);
  const [profitMarginPercent, setProfitMarginPercent] = useState<number>(20);

  // Cálculos
  const totalExpenses = transportCost + toolsCost + taxesCost + otherExpenses;
  const totalMonthlyTarget = desiredSalary + totalExpenses;
  const totalMonthlyWithProfit = totalMonthlyTarget * (1 + profitMarginPercent / 100);

  const totalMonthlyHours = daysPerMonth * hoursPerDay;
  const hourlyRate = totalMonthlyHours > 0 ? totalMonthlyWithProfit / totalMonthlyHours : 0;
  const dailyRate = hourlyRate * hoursPerDay;

  // Média estimada de tempo por ponto elétrico (ex.: 1h20 min por ponto completo)
  const estPointLabor = hourlyRate * 1.33;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" /> Seus Custos & Pretensão Salarial
          </CardTitle>
          <CardDescription>Defina quanto deseja receber e quais são suas despesas mensais de trabalho</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>Salário Líquido Pretendido / Pró-labore (R$/mês)</Label>
            <Input
              type="number"
              step="100"
              value={desiredSalary}
              onChange={(e) => setDesiredSalary(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Combustível / Transporte (R$/mês)</Label>
              <Input
                type="number"
                step="50"
                value={transportCost}
                onChange={(e) => setTransportCost(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Impostos / DAS MEI (R$/mês)</Label>
              <Input
                type="number"
                step="10"
                value={taxesCost}
                onChange={(e) => setTaxesCost(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Manutenção / Ferramentas (R$/mês)</Label>
              <Input
                type="number"
                step="50"
                value={toolsCost}
                onChange={(e) => setToolsCost(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Outras Despesas (Celular, Internet...)</Label>
              <Input
                type="number"
                step="50"
                value={otherExpenses}
                onChange={(e) => setOtherExpenses(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="pt-2 border-t grid grid-cols-3 gap-2">
            <div>
              <Label>Dias Trabalhados/Mês</Label>
              <Input
                type="number"
                min="1"
                max="31"
                value={daysPerMonth}
                onChange={(e) => setDaysPerMonth(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Horas/Dia em Obra</Label>
              <Input
                type="number"
                min="1"
                max="16"
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Margem Lucro (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={profitMarginPercent}
                onChange={(e) => setProfitMarginPercent(Number(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20 flex flex-col justify-between">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" /> Valor Mínimo da Sua Mão de Obra
          </CardTitle>
          <CardDescription>Valores sugeridos para não ter prejuízo e cobrir todos os seus custos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
              <div>
                <span className="text-xs text-muted-foreground uppercase block">Valor Mínimo da Diária</span>
                <span className="text-2xl font-bold text-primary">{brl(dailyRate)}</span>
              </div>
              <span className="text-xs px-2 py-1 bg-primary/10 text-primary font-semibold rounded">
                {hoursPerDay}h de trabalho
              </span>
            </div>

            <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
              <div>
                <span className="text-xs text-muted-foreground uppercase block">Valor Mínimo por Hora</span>
                <span className="text-xl font-bold text-foreground">{brl(hourlyRate)} / hora</span>
              </div>
              <span className="text-xs text-muted-foreground">{totalMonthlyHours}h faturadas/mês</span>
            </div>

            <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
              <div>
                <span className="text-xs text-muted-foreground uppercase block">Preço Sugerido por Ponto Instalado</span>
                <span className="text-lg font-bold text-foreground">{brl(estPointLabor)} / ponto</span>
              </div>
              <span className="text-xs text-muted-foreground">~1h20 min / ponto</span>
            </div>
          </div>

          <div className="p-3 rounded bg-secondary/80 text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Custos Fixos Mensais:</span>
              <span className="font-semibold text-foreground">{brl(totalExpenses)}</span>
            </div>
            <div className="flex justify-between">
              <span>Faturamento Mínimo Mensal Necessário:</span>
              <span className="font-semibold text-primary">{brl(totalMonthlyWithProfit)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { DollarSign, Clock, Save } from "lucide-react";
import { brl } from "@/lib/format";
import {
  COST_LABELS,
  PricingSettings,
  computeHourly,
  totalMonthlyCosts,
} from "@/lib/pricing";

type Props = {
  settings: PricingSettings;
  onChange: (s: PricingSettings) => void;
  onSave: () => void;
  saving: boolean;
};

export function PricingHourlyCard({ settings, onChange, onSave, saving }: Props) {
  const r = computeHourly(settings);
  const set = (patch: Partial<PricingSettings>) => onChange({ ...settings, ...patch });
  const setCost = (key: string, value: number) =>
    onChange({ ...settings, costs: { ...settings.costs, [key]: value } });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" /> Meta, Jornada & Custos Mensais
          </CardTitle>
          <CardDescription>
            Informe quanto deseja ganhar por mês e todos os seus custos fixos de trabalho
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Meta de ganho mensal (R$)</Label>
              <Input
                type="number"
                step="100"
                value={settings.monthly_goal}
                onChange={(e) => set({ monthly_goal: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Dias trabalhados/mês</Label>
              <Input
                type="number"
                min="1"
                max="31"
                value={settings.days_per_month}
                onChange={(e) => set({ days_per_month: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Horas por dia</Label>
              <Input
                type="number"
                min="1"
                max="16"
                value={settings.hours_per_day}
                onChange={(e) => set({ hours_per_day: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="pt-2 border-t">
            <p className="text-xs uppercase font-semibold text-muted-foreground mb-2">
              Custos mensais
            </p>
            <div className="grid grid-cols-2 gap-3">
              {COST_LABELS.map((c) => (
                <div key={c.key}>
                  <Label className="text-xs">{c.label} (R$)</Label>
                  <Input
                    type="number"
                    step="10"
                    value={settings.costs[c.key] ?? 0}
                    onChange={(e) => setCost(c.key, Number(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t">
            <Label>Margem de lucro desejada (%)</Label>
            <Input
              type="number"
              min="0"
              max="300"
              value={settings.profit_margin}
              onChange={(e) => set({ profit_margin: Number(e.target.value) })}
            />
          </div>

          <Button onClick={onSave} disabled={saving} className="w-full gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar minha hora técnica"}
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" /> Resultado da Hora Técnica
          </CardTitle>
          <CardDescription>Valores calculados a partir da sua meta e custos reais</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded-lg bg-background border">
            <span className="text-xs text-muted-foreground uppercase block">
              Valor recomendado da hora técnica
            </span>
            <span className="text-3xl font-bold text-primary">{brl(r.recommendedHour)}</span>
            <span className="text-xs text-muted-foreground block mt-1">
              com {settings.profit_margin}% de margem de lucro
            </span>
          </div>

          <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
            <div>
              <span className="text-xs text-muted-foreground uppercase block">
                Valor mínimo da hora (sem lucro)
              </span>
              <span className="text-xl font-bold">{brl(r.minimumHour)}</span>
            </div>
            <span className="text-xs text-muted-foreground">{r.monthlyHours}h/mês</span>
          </div>

          <div className="p-3 rounded-lg bg-background border flex justify-between items-center">
            <div>
              <span className="text-xs text-muted-foreground uppercase block">
                Diária recomendada
              </span>
              <span className="text-xl font-bold">{brl(r.dailyRate)}</span>
            </div>
            <span className="text-xs text-muted-foreground">{settings.hours_per_day}h de trabalho</span>
          </div>

          <div className="p-3 rounded bg-secondary/80 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Custo mensal total:</span>
              <span className="font-semibold">{brl(totalMonthlyCosts(settings.costs))}</span>
            </div>
            <div className="flex justify-between">
              <span>Faturamento mínimo necessário:</span>
              <span className="font-semibold text-primary">{brl(r.monthlyTarget)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

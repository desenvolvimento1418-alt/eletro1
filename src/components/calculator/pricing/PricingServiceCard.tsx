import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Wrench, Send, Save, FileText } from "lucide-react";
import { toast } from "sonner";
import { brl } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import {
  COMPLEXITY_OPTIONS,
  EXTRA_COST_PRESETS,
  ExtraCost,
  OpenBudget,
  computeServicePrice,
  listOpenBudgets,
  savePricingCalculation,
  saveServiceToCatalog,
  sendPricingToBudget,
} from "@/lib/pricing";

type CatalogService = { id: string; name: string; unit: string; price: number };

export function PricingServiceCard({
  recommendedHour,
  defaultMargin,
  onSaved,
}: {
  recommendedHour: number;
  defaultMargin: number;
  onSaved: () => void;
}) {
  const [services, setServices] = useState<CatalogService[]>([]);
  const [budgets, setBudgets] = useState<OpenBudget[]>([]);
  const [serviceId, setServiceId] = useState<string>("novo");
  const [serviceName, setServiceName] = useState("Serviço personalizado");

  const [useAuto, setUseAuto] = useState(true);
  const [manualHour, setManualHour] = useState<number>(70);
  const [days, setDays] = useState<number>(1);
  const [hoursPerDay, setHoursPerDay] = useState<number>(8);
  const [workers, setWorkers] = useState<number>(1);
  const [complexity, setComplexity] = useState<string>("1");
  const [margin, setMargin] = useState<number>(defaultMargin);
  const [extras, setExtras] = useState<ExtraCost[]>([]);
  const [budgetId, setBudgetId] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setMargin(defaultMargin), [defaultMargin]);

  useEffect(() => {
    (async () => {
      const [{ data: svc }, bdg] = await Promise.all([
        supabase.from("services").select("id, name, unit, price").eq("active", true).order("name"),
        listOpenBudgets(),
      ]);
      setServices((svc ?? []) as CatalogService[]);
      setBudgets(bdg);
    })();
  }, []);

  const hourlyRate = useAuto ? recommendedHour : manualHour;

  const result = useMemo(
    () =>
      computeServicePrice({
        hourlyRate,
        days,
        hoursPerDay,
        workers,
        complexityFactor: Number(complexity) || 1,
        extras,
        profitMargin: margin,
      }),
    [hourlyRate, days, hoursPerDay, workers, complexity, extras, margin]
  );

  const pickService = (id: string) => {
    setServiceId(id);
    if (id === "novo") return;
    const s = services.find((x) => x.id === id);
    if (s) setServiceName(s.name);
  };

  const addExtra = () =>
    setExtras((p) => [
      ...p,
      { id: crypto.randomUUID(), label: EXTRA_COST_PRESETS[0], value: 0 },
    ]);

  const updExtra = (id: string, patch: Partial<ExtraCost>) =>
    setExtras((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const saveHistory = async (finalPrice?: number) => {
    await savePricingCalculation({
      service_name: serviceName || "Serviço",
      estimated_hours: result.totalHours,
      workers,
      hourly_rate: hourlyRate,
      extra_costs: result.extrasTotal,
      profit_margin: margin,
      suggested_price: result.recommendedPrice,
      final_price: finalPrice ?? null,
    });
    onSaved();
  };

  const handleSaveHistory = async () => {
    setBusy(true);
    try {
      await saveHistory();
      toast.success("Cálculo salvo no histórico.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar cálculo.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCatalog = async () => {
    setBusy(true);
    try {
      await saveServiceToCatalog({
        serviceId: serviceId === "novo" ? null : serviceId,
        name: serviceName,
        price: result.recommendedPrice,
        notes: `Preço calculado: ${result.totalHours}h × ${brl(hourlyRate)} + ${brl(result.extrasTotal)} extras + ${margin}% lucro`,
      });
      await saveHistory();
      toast.success("Serviço salvo na tabela de serviços.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar serviço.");
    } finally {
      setBusy(false);
    }
  };

  const handleSendToBudget = async () => {
    if (!budgetId) {
      toast.error("Selecione um orçamento.");
      return;
    }
    setBusy(true);
    try {
      await sendPricingToBudget({
        budgetId,
        description: serviceName,
        hours: result.totalHours,
        laborValue: result.recommendedPrice - result.extrasTotal,
        extras,
      });
      await saveHistory(result.recommendedPrice);
      toast.success("Mão de obra enviada para o orçamento.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao enviar para o orçamento.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" /> Quanto cobrar pelo serviço
          </CardTitle>
          <CardDescription>
            Informe o tempo de obra e o sistema calcula a mão de obra sugerida
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Serviço</Label>
              <Select value={serviceId} onValueChange={pickService}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="novo">+ Serviço personalizado</SelectItem>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nome do serviço</Label>
              <Input value={serviceName} onChange={(e) => setServiceName(e.target.value)} />
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={useAuto ? "default" : "outline"}
              onClick={() => setUseAuto(true)}
              className="flex-1"
            >
              Hora calculada ({brl(recommendedHour)})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!useAuto ? "default" : "outline"}
              onClick={() => setUseAuto(false)}
              className="flex-1"
            >
              Hora manual
            </Button>
          </div>

          {!useAuto && (
            <div>
              <Label>Valor da hora (R$)</Label>
              <Input
                type="number"
                step="5"
                value={manualHour}
                onChange={(e) => setManualHour(Number(e.target.value))}
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Dias de obra</Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Horas por dia</Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Profissionais</Label>
              <Input
                type="number"
                min="1"
                value={workers}
                onChange={(e) => setWorkers(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Complexidade</Label>
              <Select value={complexity} onValueChange={setComplexity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMPLEXITY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Margem de lucro (%)</Label>
              <Input
                type="number"
                min="0"
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="pt-2 border-t space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase font-semibold text-muted-foreground">
                Custos extras da obra
              </p>
              <Button type="button" size="sm" variant="outline" onClick={addExtra} className="gap-1">
                <Plus className="h-3.5 w-3.5" /> Adicionar
              </Button>
            </div>
            {extras.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Deslocamento, pedágio, estacionamento, alimentação, aluguel de equipamentos...
              </p>
            )}
            {extras.map((e) => (
              <div key={e.id} className="flex gap-2 items-center">
                <Select value={e.label} onValueChange={(v) => updExtra(e.id, { label: v })}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXTRA_COST_PRESETS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="10"
                  className="w-28"
                  value={e.value}
                  onChange={(ev) => updExtra(e.id, { value: Number(ev.target.value) })}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setExtras((p) => p.filter((x) => x.id !== e.id))}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="text-base">Formação de Preço</CardTitle>
          <CardDescription>Custo real, margem, preço recomendado e lucro estimado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded-lg bg-background border">
            <span className="text-xs text-muted-foreground uppercase block">Preço recomendado</span>
            <span className="text-3xl font-bold text-primary">{brl(result.recommendedPrice)}</span>
            <span className="text-xs text-muted-foreground block mt-1">
              {result.totalHours}h de trabalho ({days} dia(s) × {hoursPerDay}h × {workers} prof.)
            </span>
          </div>

          <div className="p-3 rounded bg-secondary/80 text-xs space-y-1">
            <div className="flex justify-between">
              <span>Mão de obra ({result.totalHours}h × {brl(hourlyRate)}):</span>
              <span className="font-semibold">{brl(result.laborCost)}</span>
            </div>
            <div className="flex justify-between">
              <span>Custos adicionais:</span>
              <span className="font-semibold">{brl(result.extrasTotal)}</span>
            </div>
            <div className="flex justify-between border-t pt-1">
              <span>Custo real:</span>
              <span className="font-semibold">{brl(result.realCost)}</span>
            </div>
            <div className="flex justify-between">
              <span>Margem ({margin}%):</span>
              <span className="font-semibold text-primary">{brl(result.profitValue)}</span>
            </div>
            <div className="flex justify-between">
              <span>Lucro estimado:</span>
              <span className="font-semibold text-primary">{brl(result.profitValue)}</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs uppercase">Enviar para orçamento</Label>
            <Select value={budgetId} onValueChange={setBudgetId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um orçamento em aberto" />
              </SelectTrigger>
              <SelectContent>
                {budgets.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleSendToBudget} disabled={busy} className="w-full gap-2">
              <Send className="h-4 w-4" /> Enviar para orçamento
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={handleSaveCatalog}
                disabled={busy}
                className="gap-2"
              >
                <Save className="h-4 w-4" /> Salvar no catálogo
              </Button>
              <Button
                variant="outline"
                onClick={handleSaveHistory}
                disabled={busy}
                className="gap-2"
              >
                <FileText className="h-4 w-4" /> Salvar cálculo
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

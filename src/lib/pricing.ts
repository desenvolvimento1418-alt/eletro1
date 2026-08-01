import { supabase } from "@/integrations/supabase/client";
import { recalcBudgetTotals } from "@/lib/budget-engine";

export type PricingCosts = {
  fuel: number;
  tools: number;
  maintenance: number;
  food: number;
  phone: number;
  epi: number;
  others: number;
};

export const EMPTY_COSTS: PricingCosts = {
  fuel: 0,
  tools: 0,
  maintenance: 0,
  food: 0,
  phone: 0,
  epi: 0,
  others: 0,
};

export const COST_LABELS: { key: keyof PricingCosts; label: string }[] = [
  { key: "fuel", label: "Combustível" },
  { key: "tools", label: "Ferramentas" },
  { key: "maintenance", label: "Manutenção de equipamentos" },
  { key: "food", label: "Alimentação" },
  { key: "phone", label: "Telefone / Internet" },
  { key: "epi", label: "EPIs" },
  { key: "others", label: "Outros custos" },
];

export type PricingSettings = {
  monthly_goal: number;
  days_per_month: number;
  hours_per_day: number;
  costs: PricingCosts;
  profit_margin: number;
  hourly_rate: number;
};

export const DEFAULT_SETTINGS: PricingSettings = {
  monthly_goal: 5000,
  days_per_month: 22,
  hours_per_day: 8,
  costs: { ...EMPTY_COSTS, fuel: 600, tools: 200, phone: 120, epi: 80 },
  profit_margin: 20,
  hourly_rate: 0,
};

export type ExtraCost = { id: string; label: string; value: number };

export const EXTRA_COST_PRESETS = [
  "Deslocamento",
  "Pedágio",
  "Estacionamento",
  "Alimentação",
  "Aluguel de equipamentos",
  "Outros",
];

export const COMPLEXITY_OPTIONS = [
  { value: "1", label: "Simples (sem acréscimo)", factor: 1 },
  { value: "1.15", label: "Média (+15%)", factor: 1.15 },
  { value: "1.3", label: "Complexa (+30%)", factor: 1.3 },
  { value: "1.5", label: "Alta / risco (+50%)", factor: 1.5 },
];

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function totalMonthlyCosts(costs: PricingCosts) {
  return COST_LABELS.reduce((s, c) => s + n(costs[c.key]), 0);
}

export type HourlyResult = {
  monthlyCosts: number;
  monthlyTarget: number;
  monthlyHours: number;
  minimumHour: number;
  recommendedHour: number;
  dailyRate: number;
};

export function computeHourly(s: PricingSettings): HourlyResult {
  const monthlyCosts = totalMonthlyCosts(s.costs);
  const monthlyTarget = n(s.monthly_goal) + monthlyCosts;
  const monthlyHours = Math.max(0, n(s.days_per_month) * n(s.hours_per_day));
  const minimumHour = monthlyHours > 0 ? monthlyTarget / monthlyHours : 0;
  const recommendedHour = minimumHour * (1 + n(s.profit_margin) / 100);
  return {
    monthlyCosts,
    monthlyTarget,
    monthlyHours,
    minimumHour,
    recommendedHour,
    dailyRate: recommendedHour * n(s.hours_per_day),
  };
}

export type ServicePriceInput = {
  hourlyRate: number;
  days: number;
  hoursPerDay: number;
  workers: number;
  complexityFactor: number;
  extras: ExtraCost[];
  profitMargin: number;
};

export type ServicePriceResult = {
  totalHours: number;
  laborCost: number;
  extrasTotal: number;
  realCost: number;
  profitValue: number;
  recommendedPrice: number;
};

export function computeServicePrice(i: ServicePriceInput): ServicePriceResult {
  const totalHours = Math.max(0, n(i.days) * n(i.hoursPerDay));
  const laborCost = totalHours * n(i.hourlyRate) * Math.max(1, n(i.workers)) * (n(i.complexityFactor) || 1);
  const extrasTotal = i.extras.reduce((s, e) => s + n(e.value), 0);
  const realCost = laborCost + extrasTotal;
  const profitValue = realCost * (n(i.profitMargin) / 100);
  return {
    totalHours,
    laborCost,
    extrasTotal,
    realCost,
    profitValue,
    recommendedPrice: realCost + profitValue,
  };
}

export async function loadPricingSettings(): Promise<PricingSettings> {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) return { ...DEFAULT_SETTINGS };
  const { data } = await supabase
    .from("pricing_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) return { ...DEFAULT_SETTINGS };
  return {
    monthly_goal: n(data.monthly_goal),
    days_per_month: n(data.days_per_month),
    hours_per_day: n(data.hours_per_day),
    costs: { ...EMPTY_COSTS, ...((data.costs as Partial<PricingCosts>) ?? {}) },
    profit_margin: n(data.profit_margin),
    hourly_rate: n(data.hourly_rate),
  };
}

export async function savePricingSettings(s: PricingSettings, hourlyRate: number) {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");
  const { error } = await supabase.from("pricing_settings").upsert(
    {
      user_id: user.id,
      monthly_goal: s.monthly_goal,
      days_per_month: s.days_per_month,
      hours_per_day: s.hours_per_day,
      costs: s.costs as unknown as Record<string, number>,
      profit_margin: s.profit_margin,
      hourly_rate: hourlyRate,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

export type PricingCalculation = {
  id: string;
  service_name: string;
  mode: string;
  estimated_hours: number;
  workers: number;
  hourly_rate: number;
  extra_costs: number;
  profit_margin: number;
  suggested_price: number;
  final_price: number | null;
  notes: string | null;
  created_at: string;
};

export async function listPricingHistory(): Promise<PricingCalculation[]> {
  const { data } = await supabase
    .from("pricing_calculations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as PricingCalculation[];
}

export async function savePricingCalculation(payload: {
  service_name: string;
  mode?: string;
  estimated_hours: number;
  workers: number;
  hourly_rate: number;
  extra_costs: number;
  profit_margin: number;
  suggested_price: number;
  final_price?: number | null;
  notes?: string | null;
}) {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");
  const { error } = await supabase.from("pricing_calculations").insert({
    user_id: user.id,
    mode: "servico",
    ...payload,
  });
  if (error) throw error;
}

export async function updateFinalPrice(id: string, finalPrice: number) {
  const { error } = await supabase
    .from("pricing_calculations")
    .update({ final_price: finalPrice })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePricingCalculation(id: string) {
  await supabase.from("pricing_calculations").delete().eq("id", id);
}

/** Cria (ou atualiza) um serviço no catálogo com o valor calculado. */
export async function saveServiceToCatalog(params: {
  serviceId?: string | null;
  name: string;
  price: number;
  unit?: string;
  notes?: string | null;
}) {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");
  if (params.serviceId) {
    const { error } = await supabase
      .from("services")
      .update({ price: params.price, notes: params.notes ?? null })
      .eq("id", params.serviceId);
    if (error) throw error;
    return params.serviceId;
  }
  const { data, error } = await supabase
    .from("services")
    .insert({
      user_id: user.id,
      name: params.name,
      unit: params.unit ?? "serviço",
      price: params.price,
      category: "Mão de obra",
      notes: params.notes ?? null,
      active: true,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export type OpenBudget = { id: string; title: string; status: string; created_at: string };

export async function listOpenBudgets(): Promise<OpenBudget[]> {
  const { data } = await supabase
    .from("budgets")
    .select("id, title, status, created_at")
    .not("status", "in", '("assinado","aprovado","recusado","cancelado","finalizado")')
    .order("created_at", { ascending: false })
    .limit(30);
  return (data ?? []) as OpenBudget[];
}

/** Envia o cálculo como item de mão de obra para um orçamento existente. */
export async function sendPricingToBudget(params: {
  budgetId: string;
  description: string;
  hours: number;
  laborValue: number;
  extras: ExtraCost[];
}) {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp.user;
  if (!user) throw new Error("Sessão expirada.");

  const { data: last } = await supabase
    .from("budget_items")
    .select("sort_order")
    .eq("budget_id", params.budgetId)
    .order("sort_order", { ascending: false })
    .limit(1);
  let sort = (last?.[0]?.sort_order ?? -1) + 1;

  const rows = [
    {
      user_id: user.id,
      budget_id: params.budgetId,
      item_kind: "service",
      description: `${params.description} (mão de obra — ${params.hours}h estimadas)`,
      unit: "serviço",
      quantity: 1,
      unit_price: params.laborValue,
      total: params.laborValue,
      supplied_by: "electrician",
      origin: "manual",
      sort_order: sort++,
    },
    ...params.extras
      .filter((e) => Number(e.value) > 0)
      .map((e) => ({
        user_id: user.id,
        budget_id: params.budgetId,
        item_kind: "service",
        description: `Custo adicional — ${e.label}`,
        unit: "verba",
        quantity: 1,
        unit_price: Number(e.value),
        total: Number(e.value),
        supplied_by: "electrician",
        origin: "manual",
        sort_order: sort++,
      })),
  ];

  const { error } = await supabase.from("budget_items").insert(rows);
  if (error) throw error;
  await recalcBudgetTotals(params.budgetId);
}

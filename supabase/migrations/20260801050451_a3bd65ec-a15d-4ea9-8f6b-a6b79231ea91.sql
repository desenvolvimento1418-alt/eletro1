CREATE TABLE public.pricing_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  monthly_goal numeric NOT NULL DEFAULT 5000,
  days_per_month integer NOT NULL DEFAULT 22,
  hours_per_day numeric NOT NULL DEFAULT 8,
  costs jsonb NOT NULL DEFAULT '{}'::jsonb,
  profit_margin numeric NOT NULL DEFAULT 20,
  hourly_rate numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_settings TO authenticated;
GRANT ALL ON public.pricing_settings TO service_role;
ALTER TABLE public.pricing_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own pricing settings" ON public.pricing_settings FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_pricing_settings_updated_at BEFORE UPDATE ON public.pricing_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.pricing_calculations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_name text NOT NULL,
  mode text NOT NULL DEFAULT 'servico',
  estimated_hours numeric NOT NULL DEFAULT 0,
  workers integer NOT NULL DEFAULT 1,
  hourly_rate numeric NOT NULL DEFAULT 0,
  extra_costs numeric NOT NULL DEFAULT 0,
  profit_margin numeric NOT NULL DEFAULT 0,
  suggested_price numeric NOT NULL DEFAULT 0,
  final_price numeric,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_calculations TO authenticated;
GRANT ALL ON public.pricing_calculations TO service_role;
ALTER TABLE public.pricing_calculations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own pricing calculations" ON public.pricing_calculations FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX idx_pricing_calculations_user ON public.pricing_calculations(user_id, created_at DESC);
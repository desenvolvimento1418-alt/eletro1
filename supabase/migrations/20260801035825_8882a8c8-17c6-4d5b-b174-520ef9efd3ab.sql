CREATE TABLE public.work_occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  work_id uuid REFERENCES public.work_schedules(id) ON DELETE SET NULL,
  service_order_id uuid REFERENCES public.service_orders(id) ON DELETE SET NULL,
  budget_id uuid REFERENCES public.budgets(id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'geral',
  description text NOT NULL,
  responsible text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_occurrences TO authenticated;
GRANT ALL ON public.work_occurrences TO service_role;
ALTER TABLE public.work_occurrences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own work occurrences" ON public.work_occurrences FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.work_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  budget_id uuid REFERENCES public.budgets(id) ON DELETE SET NULL,
  service_order_id uuid REFERENCES public.service_orders(id) ON DELETE SET NULL,
  work_id uuid REFERENCES public.work_schedules(id) ON DELETE SET NULL,
  amount numeric NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'pix',
  paid_at date NOT NULL DEFAULT current_date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_payments TO authenticated;
GRANT ALL ON public.work_payments TO service_role;
ALTER TABLE public.work_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own work payments" ON public.work_payments FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_work_occurrences_project ON public.work_occurrences(project_id);
CREATE INDEX idx_work_occurrences_os ON public.work_occurrences(service_order_id);
CREATE INDEX idx_work_payments_project ON public.work_payments(project_id);
CREATE INDEX idx_work_payments_budget ON public.work_payments(budget_id);

ALTER TABLE public.service_orders
  ADD COLUMN IF NOT EXISTS warranty_months integer NOT NULL DEFAULT 12,
  ADD COLUMN IF NOT EXISTS warranty_terms text,
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS completed_services jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TRIGGER update_work_occurrences_updated_at BEFORE UPDATE ON public.work_occurrences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_work_payments_updated_at BEFORE UPDATE ON public.work_payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
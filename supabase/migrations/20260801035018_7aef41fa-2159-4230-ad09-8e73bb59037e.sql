-- Contador sequencial por usuário/ano
CREATE TABLE public.service_order_counters (
  user_id uuid NOT NULL,
  year integer NOT NULL,
  last_number integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, year)
);
GRANT SELECT, INSERT, UPDATE ON public.service_order_counters TO authenticated;
GRANT ALL ON public.service_order_counters TO service_role;
ALTER TABLE public.service_order_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own os counters" ON public.service_order_counters FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.service_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  os_number text NOT NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  budget_id uuid REFERENCES public.budgets(id) ON DELETE SET NULL,
  work_id uuid REFERENCES public.work_schedules(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'aberta',
  priority text NOT NULL DEFAULT 'media',
  due_date date,
  service_types text,
  service_description text,
  technical_manager text,
  electrician text,
  team text,
  location text,
  technical_notes text,
  occurrences text,
  pending_items text,
  execution_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_signature_name text,
  client_signature_data text,
  client_signed_at timestamptz,
  worker_signature_name text,
  worker_signature_data text,
  worker_signed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, os_number)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_orders TO authenticated;
GRANT ALL ON public.service_orders TO service_role;
ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own service orders" ON public.service_orders FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_service_orders_user ON public.service_orders(user_id, issued_at DESC);
CREATE INDEX idx_service_orders_project ON public.service_orders(project_id);
CREATE INDEX idx_service_orders_budget ON public.service_orders(budget_id);

CREATE TRIGGER update_service_orders_updated_at BEFORE UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.service_order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_order_id uuid NOT NULL REFERENCES public.service_orders(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  description text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.service_order_events TO authenticated;
GRANT ALL ON public.service_order_events TO service_role;
ALTER TABLE public.service_order_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own os events" ON public.service_order_events FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX idx_os_events_os ON public.service_order_events(service_order_id, occurred_at);

ALTER TABLE public.project_photos ADD COLUMN IF NOT EXISTS service_order_id uuid REFERENCES public.service_orders(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_project_photos_os ON public.project_photos(service_order_id);

-- Numeração sequencial única (nunca reutilizada)
CREATE OR REPLACE FUNCTION public.next_service_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  y integer := EXTRACT(YEAR FROM now())::int;
  n integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  INSERT INTO public.service_order_counters(user_id, year, last_number)
  VALUES (uid, y, 1)
  ON CONFLICT (user_id, year)
  DO UPDATE SET last_number = public.service_order_counters.last_number + 1
  RETURNING last_number INTO n;
  RETURN 'OS-' || y::text || '-' || lpad(n::text, 6, '0');
END;
$$;
REVOKE ALL ON FUNCTION public.next_service_order_number() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.next_service_order_number() TO authenticated;
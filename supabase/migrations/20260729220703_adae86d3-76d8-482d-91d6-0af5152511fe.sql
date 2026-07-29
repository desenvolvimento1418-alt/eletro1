
-- ============ CLIENTES ============
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  document TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients TO authenticated;
GRANT ALL ON public.clients TO service_role;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own clients" ON public.clients FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ PROJETOS ============
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  property_type TEXT NOT NULL DEFAULT 'residencial',
  address TEXT,
  description TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'rascunho',
  supply_type TEXT DEFAULT 'monofasico',
  voltage TEXT DEFAULT '127',
  service_type TEXT NOT NULL DEFAULT 'instalacao_nova',
  checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own projects" ON public.projects FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ AMBIENTES ============
CREATE TABLE public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area NUMERIC,
  width NUMERIC,
  length NUMERIC,
  distance_to_panel_m NUMERIC,
  panel_reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own rooms" ON public.rooms FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ PONTOS ELETRICOS ============
CREATE TABLE public.electrical_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  point_type TEXT NOT NULL,
  name TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  voltage TEXT,
  power_w NUMERIC,
  composition_rule_id UUID,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.electrical_points TO authenticated;
GRANT ALL ON public.electrical_points TO service_role;
ALTER TABLE public.electrical_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own points" ON public.electrical_points FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ MATERIAIS ============
CREATE TABLE public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  unit TEXT NOT NULL DEFAULT 'un',
  price NUMERIC NOT NULL DEFAULT 0,
  brand TEXT,
  supplier TEXT,
  code TEXT,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own materials" ON public.materials FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ SERVICOS ============
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  unit TEXT NOT NULL DEFAULT 'un',
  price NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own services" ON public.services FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ REGRAS DE COMPOSICAO ============
CREATE TABLE public.composition_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  point_type TEXT NOT NULL,
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.composition_rules TO authenticated;
GRANT ALL ON public.composition_rules TO service_role;
ALTER TABLE public.composition_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own comp rules" ON public.composition_rules FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.composition_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_id UUID NOT NULL REFERENCES public.composition_rules(id) ON DELETE CASCADE,
  item_kind TEXT NOT NULL,
  material_id UUID REFERENCES public.materials(id) ON DELETE SET NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  quantity_per_point NUMERIC NOT NULL DEFAULT 1,
  notes TEXT
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.composition_items TO authenticated;
GRANT ALL ON public.composition_items TO service_role;
ALTER TABLE public.composition_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own comp items" ON public.composition_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ ORCAMENTOS ============
CREATE TABLE public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'rascunho',
  kind TEXT NOT NULL DEFAULT 'projeto',
  discount_type TEXT DEFAULT 'valor',
  discount_value NUMERIC NOT NULL DEFAULT 0,
  extra_cost NUMERIC NOT NULL DEFAULT 0,
  extra_cost_label TEXT,
  payment_terms TEXT,
  observations TEXT,
  validity_days INTEGER DEFAULT 15,
  materials_total NUMERIC NOT NULL DEFAULT 0,
  services_total NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL DEFAULT 0,
  share_token TEXT UNIQUE,
  token_expires_at TIMESTAMPTZ,
  token_revoked BOOLEAN NOT NULL DEFAULT false,
  viewed_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  decided_by TEXT,
  sent_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budgets TO authenticated;
GRANT ALL ON public.budgets TO service_role;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own budgets" ON public.budgets FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX idx_budgets_share_token ON public.budgets(share_token) WHERE share_token IS NOT NULL;

CREATE TABLE public.budget_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  item_kind TEXT NOT NULL,
  ref_id UUID,
  description TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'un',
  quantity NUMERIC NOT NULL DEFAULT 1,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  origin TEXT DEFAULT 'manual',
  supplied_by TEXT NOT NULL DEFAULT 'electrician' CHECK (supplied_by IN ('electrician','client')),
  sort_order INTEGER NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budget_items TO authenticated;
GRANT ALL ON public.budget_items TO service_role;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own budget items" ON public.budget_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ HISTORICO ============
CREATE TABLE public.project_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_history TO authenticated;
GRANT ALL ON public.project_history TO service_role;
ALTER TABLE public.project_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own history" ON public.project_history FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ PERFIL ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  company_name TEXT,
  phone TEXT,
  email TEXT,
  document TEXT,
  crea_cft TEXT,
  address TEXT,
  logo_url TEXT,
  webhook_url TEXT,
  notify_whatsapp_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile" ON public.profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ============ FOTOS DA OBRA ============
CREATE TABLE public.project_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  step_key TEXT,
  category TEXT NOT NULL DEFAULT 'antes',
  photo_url TEXT NOT NULL,
  storage_path TEXT,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_photos TO authenticated;
GRANT ALL ON public.project_photos TO service_role;
ALTER TABLE public.project_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own photos" ON public.project_photos FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX idx_project_photos_project ON public.project_photos(project_id);

-- Trigger de criacao de perfil
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE INDEX idx_projects_user ON public.projects(user_id);
CREATE INDEX idx_projects_client ON public.projects(client_id);
CREATE INDEX idx_rooms_project ON public.rooms(project_id);
CREATE INDEX idx_points_project ON public.electrical_points(project_id);
CREATE INDEX idx_points_room ON public.electrical_points(room_id);
CREATE INDEX idx_budgets_project ON public.budgets(project_id);
CREATE INDEX idx_budget_items_budget ON public.budget_items(budget_id);
CREATE INDEX idx_comp_items_rule ON public.composition_items(rule_id);

-- ============ EVENTOS DE ORCAMENTO ============
CREATE TABLE public.budget_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'professional',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_budget_events_budget_id ON public.budget_events(budget_id);
GRANT SELECT, INSERT ON public.budget_events TO authenticated;
GRANT ALL ON public.budget_events TO service_role;
ALTER TABLE public.budget_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own budget events read" ON public.budget_events FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own budget events insert" ON public.budget_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.get_budget_by_token(_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.budgets%ROWTYPE;
  result jsonb;
  items jsonb;
  client_row jsonb;
  profile_row jsonb;
  project_row jsonb;
BEGIN
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'not_found');
  END IF;
  IF b.token_revoked THEN
    RETURN jsonb_build_object('error', 'revoked');
  END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN
    RETURN jsonb_build_object('error', 'expired');
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(i) ORDER BY (i.sort_order)), '[]'::jsonb) INTO items
  FROM (SELECT * FROM public.budget_items WHERE budget_id = b.id ORDER BY sort_order) i;

  SELECT to_jsonb(c) - 'user_id' INTO client_row
  FROM public.clients c WHERE c.id = b.client_id;

  SELECT jsonb_build_object(
    'full_name', p.full_name,
    'company_name', p.company_name,
    'phone', p.phone,
    'email', p.email,
    'logo_url', p.logo_url,
    'document', p.document,
    'address', p.address
  ) INTO profile_row
  FROM public.profiles p WHERE p.id = b.user_id;

  SELECT jsonb_build_object('name', pr.name, 'address', pr.address) INTO project_row
  FROM public.projects pr WHERE pr.id = b.project_id;

  result := jsonb_build_object(
    'id', b.id,
    'title', b.title,
    'version', b.version,
    'status', b.status,
    'kind', b.kind,
    'discount_type', b.discount_type,
    'discount_value', b.discount_value,
    'extra_cost', b.extra_cost,
    'extra_cost_label', b.extra_cost_label,
    'payment_terms', b.payment_terms,
    'observations', b.observations,
    'validity_days', b.validity_days,
    'materials_total', b.materials_total,
    'services_total', b.services_total,
    'grand_total', b.grand_total,
    'created_at', b.created_at,
    'sent_at', b.sent_at,
    'viewed_at', b.viewed_at,
    'approved_at', b.approved_at,
    'rejected_at', b.rejected_at,
    'rejection_reason', b.rejection_reason,
    'items', items,
    'client', client_row,
    'profile', profile_row,
    'project', project_row
  );

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_budget_view(_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.budgets%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND OR b.token_revoked THEN RETURN; END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN; END IF;
  IF b.status IN ('aprovado','recusado','cancelado','finalizado') THEN RETURN; END IF;

  IF b.viewed_at IS NULL THEN
    UPDATE public.budgets
      SET viewed_at = now(),
          status = CASE WHEN status IN ('enviado','rascunho') THEN 'visualizado' ELSE status END
      WHERE id = b.id;
    INSERT INTO public.budget_events(budget_id, user_id, event_type, actor)
      VALUES (b.id, b.user_id, 'viewed', 'client');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_budget_by_token(_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.budgets%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN RETURN jsonb_build_object('error','not_found'); END IF;
  IF b.token_revoked THEN RETURN jsonb_build_object('error','revoked'); END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN jsonb_build_object('error','expired'); END IF;
  IF b.status IN ('aprovado','recusado','cancelado','finalizado') THEN
    RETURN jsonb_build_object('error','already_decided','status', b.status);
  END IF;

  UPDATE public.budgets
    SET status = 'aprovado', approved_at = now(), decided_by = 'client'
    WHERE id = b.id;

  INSERT INTO public.budget_events(budget_id, user_id, event_type, actor)
    VALUES (b.id, b.user_id, 'approved', 'client');

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_budget_by_token(_token text, _reason text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.budgets%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN RETURN jsonb_build_object('error','not_found'); END IF;
  IF b.token_revoked THEN RETURN jsonb_build_object('error','revoked'); END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN jsonb_build_object('error','expired'); END IF;
  IF b.status IN ('aprovado','recusado','cancelado','finalizado') THEN
    RETURN jsonb_build_object('error','already_decided','status', b.status);
  END IF;

  UPDATE public.budgets
    SET status = 'recusado', rejected_at = now(), rejection_reason = _reason, decided_by = 'client'
    WHERE id = b.id;

  INSERT INTO public.budget_events(budget_id, user_id, event_type, actor, metadata)
    VALUES (b.id, b.user_id, 'rejected', 'client', jsonb_build_object('reason', _reason));

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_budget_by_token(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_budget_by_token(text) TO anon;
REVOKE EXECUTE ON FUNCTION public.record_budget_view(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.record_budget_view(text) TO anon;
REVOKE EXECUTE ON FUNCTION public.approve_budget_by_token(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.approve_budget_by_token(text) TO anon;
REVOKE EXECUTE ON FUNCTION public.reject_budget_by_token(text, text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.reject_budget_by_token(text, text) TO anon;

ALTER TABLE public.budgets REPLICA IDENTITY FULL;
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.budgets;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

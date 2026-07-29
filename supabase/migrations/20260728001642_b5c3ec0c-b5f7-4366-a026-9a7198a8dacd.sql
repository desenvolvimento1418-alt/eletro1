
-- Add new fields to budgets
ALTER TABLE public.budgets
  ADD COLUMN IF NOT EXISTS share_token text UNIQUE,
  ADD COLUMN IF NOT EXISTS token_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS token_revoked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS viewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS decided_by text;

CREATE INDEX IF NOT EXISTS idx_budgets_share_token ON public.budgets(share_token) WHERE share_token IS NOT NULL;

-- budget_events history table
CREATE TABLE IF NOT EXISTS public.budget_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  budget_id uuid NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  actor text NOT NULL DEFAULT 'professional',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_budget_events_budget_id ON public.budget_events(budget_id);

GRANT SELECT, INSERT ON public.budget_events TO authenticated;
GRANT ALL ON public.budget_events TO service_role;

ALTER TABLE public.budget_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own budget events read"
  ON public.budget_events FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "own budget events insert"
  ON public.budget_events FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Public functions (SECURITY DEFINER) for token-based access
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
  status_out text;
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

  status_out := b.status;

  result := jsonb_build_object(
    'id', b.id,
    'title', b.title,
    'version', b.version,
    'status', status_out,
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
    SET status = 'aprovado',
        approved_at = now(),
        decided_by = 'client'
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
    SET status = 'recusado',
        rejected_at = now(),
        rejection_reason = _reason,
        decided_by = 'client'
    WHERE id = b.id;

  INSERT INTO public.budget_events(budget_id, user_id, event_type, actor, metadata)
    VALUES (b.id, b.user_id, 'rejected', 'client', jsonb_build_object('reason', _reason));

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Allow anon/authenticated to call the public functions
GRANT EXECUTE ON FUNCTION public.get_budget_by_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_budget_view(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_budget_by_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reject_budget_by_token(text, text) TO anon, authenticated;

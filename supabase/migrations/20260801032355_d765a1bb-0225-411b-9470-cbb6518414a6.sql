ALTER TABLE public.budgets
  ADD COLUMN IF NOT EXISTS root_budget_id uuid,
  ADD COLUMN IF NOT EXISTS parent_budget_id uuid,
  ADD COLUMN IF NOT EXISTS change_request text,
  ADD COLUMN IF NOT EXISTS change_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS signed_at timestamptz,
  ADD COLUMN IF NOT EXISTS signature_data text,
  ADD COLUMN IF NOT EXISTS signature_name text,
  ADD COLUMN IF NOT EXISTS signature_ip text,
  ADD COLUMN IF NOT EXISTS signature_user_agent text;

UPDATE public.budgets SET root_budget_id = id WHERE root_budget_id IS NULL;

CREATE INDEX IF NOT EXISTS budgets_root_idx ON public.budgets(root_budget_id);

CREATE OR REPLACE FUNCTION public.get_budget_by_token(_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  b public.budgets%ROWTYPE;
  result jsonb; items jsonb; client_row jsonb; profile_row jsonb; project_row jsonb;
BEGIN
  IF _token IS NULL OR length(_token) < 24 THEN RETURN jsonb_build_object('error','not_found'); END IF;
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN RETURN jsonb_build_object('error', 'not_found'); END IF;
  IF b.token_revoked THEN RETURN jsonb_build_object('error', 'revoked'); END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN jsonb_build_object('error', 'expired'); END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(i) ORDER BY (i.sort_order)), '[]'::jsonb) INTO items
  FROM (SELECT * FROM public.budget_items WHERE budget_id = b.id ORDER BY sort_order) i;

  SELECT to_jsonb(c) - 'user_id' INTO client_row FROM public.clients c WHERE c.id = b.client_id;

  SELECT jsonb_build_object('full_name', p.full_name,'company_name', p.company_name,'phone', p.phone,'email', p.email,'logo_url', p.logo_url,'document', p.document,'address', p.address)
  INTO profile_row FROM public.profiles p WHERE p.id = b.user_id;

  SELECT jsonb_build_object('name', pr.name, 'address', pr.address) INTO project_row
  FROM public.projects pr WHERE pr.id = b.project_id;

  result := jsonb_build_object('id', b.id,'user_id', b.user_id,'title', b.title,'version', b.version,'status', b.status,'kind', b.kind,
    'discount_type', b.discount_type,'discount_value', b.discount_value,'extra_cost', b.extra_cost,
    'extra_cost_label', b.extra_cost_label,'payment_terms', b.payment_terms,'observations', b.observations,
    'validity_days', b.validity_days,'materials_total', b.materials_total,'services_total', b.services_total,
    'grand_total', b.grand_total,'created_at', b.created_at,'sent_at', b.sent_at,'viewed_at', b.viewed_at,
    'approved_at', b.approved_at,'rejected_at', b.rejected_at,'rejection_reason', b.rejection_reason,
    'change_request', b.change_request,'change_requested_at', b.change_requested_at,
    'signed_at', b.signed_at,'signature_name', b.signature_name,'signature_data', b.signature_data,
    'items', items,'client', client_row,'profile', profile_row,'project', project_row);
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.request_change_by_token(_token text, _message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.budgets%ROWTYPE; msg text;
BEGIN
  IF _token IS NULL OR length(_token) < 24 THEN RETURN jsonb_build_object('error','not_found'); END IF;
  msg := btrim(coalesce(_message, ''));
  IF length(msg) < 5 THEN RETURN jsonb_build_object('error','message_required'); END IF;
  msg := left(msg, 2000);
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN RETURN jsonb_build_object('error','not_found'); END IF;
  IF b.token_revoked THEN RETURN jsonb_build_object('error','revoked'); END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN jsonb_build_object('error','expired'); END IF;
  IF b.status IN ('aprovado','assinado','recusado','cancelado','finalizado','concluido') THEN
    RETURN jsonb_build_object('error','already_decided','status', b.status);
  END IF;
  UPDATE public.budgets
     SET status = 'revisao_solicitada', change_request = msg, change_requested_at = now(), decided_by = 'client'
   WHERE id = b.id;
  INSERT INTO public.budget_events(budget_id, user_id, event_type, actor, metadata)
    VALUES (b.id, b.user_id, 'change_requested', 'client', jsonb_build_object('message', msg));
  RETURN jsonb_build_object('ok', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.sign_budget_by_token(
  _token text,
  _name text,
  _signature text,
  _user_agent text DEFAULT NULL,
  _ip text DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.budgets%ROWTYPE; nm text;
BEGIN
  IF _token IS NULL OR length(_token) < 24 THEN RETURN jsonb_build_object('error','not_found'); END IF;
  nm := btrim(coalesce(_name, ''));
  IF length(nm) < 3 THEN RETURN jsonb_build_object('error','name_required'); END IF;
  IF _signature IS NULL OR length(_signature) < 100 THEN RETURN jsonb_build_object('error','signature_required'); END IF;
  IF length(_signature) > 400000 THEN RETURN jsonb_build_object('error','signature_too_large'); END IF;
  SELECT * INTO b FROM public.budgets WHERE share_token = _token;
  IF NOT FOUND THEN RETURN jsonb_build_object('error','not_found'); END IF;
  IF b.token_revoked THEN RETURN jsonb_build_object('error','revoked'); END IF;
  IF b.token_expires_at IS NOT NULL AND b.token_expires_at < now() THEN RETURN jsonb_build_object('error','expired'); END IF;
  IF b.status IN ('assinado','recusado','cancelado') THEN
    RETURN jsonb_build_object('error','already_decided','status', b.status);
  END IF;

  UPDATE public.budgets
     SET status = 'assinado',
         approved_at = COALESCE(b.approved_at, now()),
         signed_at = now(),
         signature_name = left(nm, 200),
         signature_data = _signature,
         signature_ip = left(coalesce(_ip, ''), 100),
         signature_user_agent = left(coalesce(_user_agent, ''), 400),
         decided_by = 'client'
   WHERE id = b.id;

  INSERT INTO public.budget_events(budget_id, user_id, event_type, actor, metadata)
    VALUES (b.id, b.user_id, 'signed', 'client',
      jsonb_build_object('name', left(nm,200), 'ip', left(coalesce(_ip,''),100), 'user_agent', left(coalesce(_user_agent,''),400)));
  RETURN jsonb_build_object('ok', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.request_change_by_token(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sign_budget_by_token(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_change_by_token(text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sign_budget_by_token(text, text, text, text, text) TO anon, authenticated, service_role;
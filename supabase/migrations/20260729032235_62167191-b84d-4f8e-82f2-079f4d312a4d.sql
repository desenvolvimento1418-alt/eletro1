-- Lock down SECURITY DEFINER functions: revoke default PUBLIC EXECUTE,
-- grant EXECUTE only to the roles that actually need it.

-- Internal trigger function; should not be callable via API by anyone.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Token-based budget access is used by the PUBLIC client link (no auth),
-- so anon must keep EXECUTE. Deny signed-in-only routes and remove default PUBLIC grant.
REVOKE EXECUTE ON FUNCTION public.get_budget_by_token(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.get_budget_by_token(text) TO anon;

REVOKE EXECUTE ON FUNCTION public.record_budget_view(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.record_budget_view(text) TO anon;

REVOKE EXECUTE ON FUNCTION public.approve_budget_by_token(text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.approve_budget_by_token(text) TO anon;

REVOKE EXECUTE ON FUNCTION public.reject_budget_by_token(text, text) FROM PUBLIC, authenticated;
GRANT  EXECUTE ON FUNCTION public.reject_budget_by_token(text, text) TO anon;
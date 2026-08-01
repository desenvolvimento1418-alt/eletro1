ALTER TABLE public.project_photos ADD COLUMN IF NOT EXISTS draft_key text;
CREATE INDEX IF NOT EXISTS project_photos_draft_key_idx ON public.project_photos (draft_key) WHERE draft_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS project_photos_project_idx ON public.project_photos (project_id);
CREATE INDEX IF NOT EXISTS project_photos_client_idx ON public.project_photos (client_id);
CREATE INDEX IF NOT EXISTS project_photos_budget_idx ON public.project_photos (budget_id);
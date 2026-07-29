ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'instalacao_nova',
  ADD COLUMN IF NOT EXISTS checklist jsonb NOT NULL DEFAULT '{}'::jsonb;
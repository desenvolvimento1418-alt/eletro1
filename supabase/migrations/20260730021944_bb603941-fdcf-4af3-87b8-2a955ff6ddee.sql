ALTER TABLE public.project_photos
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS budget_id uuid,
  ADD COLUMN IF NOT EXISTS room_name text;

CREATE INDEX IF NOT EXISTS project_photos_client_idx ON public.project_photos (client_id);
CREATE INDEX IF NOT EXISTS project_photos_budget_idx ON public.project_photos (budget_id);
CREATE INDEX IF NOT EXISTS project_photos_project_idx ON public.project_photos (project_id);

-- Backfill client_id from the related project
UPDATE public.project_photos ph
SET client_id = pr.client_id
FROM public.projects pr
WHERE ph.project_id = pr.id AND ph.client_id IS NULL;
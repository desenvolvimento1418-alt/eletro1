ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS width numeric,
  ADD COLUMN IF NOT EXISTS length numeric,
  ADD COLUMN IF NOT EXISTS distance_to_panel_m numeric,
  ADD COLUMN IF NOT EXISTS panel_reference text;
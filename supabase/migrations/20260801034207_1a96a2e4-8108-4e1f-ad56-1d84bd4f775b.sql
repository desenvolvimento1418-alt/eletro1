CREATE TABLE public.work_time_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  work_id uuid NOT NULL REFERENCES public.work_schedules(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  reason text,
  note text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_time_events TO authenticated;
GRANT ALL ON public.work_time_events TO service_role;

ALTER TABLE public.work_time_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own work time events" ON public.work_time_events
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX work_time_events_work_idx ON public.work_time_events(work_id, occurred_at);

ALTER TABLE public.work_schedules
  ADD COLUMN IF NOT EXISTS planned_minutes integer,
  ADD COLUMN IF NOT EXISTS timer_state text NOT NULL DEFAULT 'idle';
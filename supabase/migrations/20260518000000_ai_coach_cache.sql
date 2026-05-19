CREATE TABLE ai_coach_cache (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type          text        NOT NULL CHECK (type IN ('nudge', 'reflection_week', 'reflection_month')),
  content       text        NOT NULL,
  generated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_coach_cache_lookup ON ai_coach_cache (user_id, type, generated_at DESC);

ALTER TABLE ai_coach_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can read own ai cache"
  ON ai_coach_cache FOR SELECT
  USING (auth.uid() = user_id);

-- Enable RLS and create policies for the three core tables.
-- These tables are queried by the client SDK (anon key), so RLS is the
-- only thing preventing one authenticated user from reading another's data.

-- ─── habits ────────────────────────────────────────────────────────────────

ALTER TABLE habits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habits: owner access"
  ON habits
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── habit_completions ─────────────────────────────────────────────────────

ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habit_completions: owner access"
  ON habit_completions
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── user_settings ─────────────────────────────────────────────────────────

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_settings: owner access"
  ON user_settings
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

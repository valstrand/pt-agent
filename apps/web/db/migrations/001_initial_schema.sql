-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  full_name TEXT,
  birth_year INT,
  sex TEXT,
  height_cm INT,
  weight_kg NUMERIC,
  locale TEXT DEFAULT 'nb' NOT NULL
);

-- Integrations table
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('strava')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  status TEXT DEFAULT 'active' NOT NULL,
  access_token TEXT,
  refresh_token_encrypted TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  scope TEXT,
  provider_athlete_id TEXT,
  last_sync_at TIMESTAMPTZ,
  UNIQUE(user_id, provider)
);

-- Workouts table
CREATE TABLE workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('manual', 'strava')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  sport TEXT NOT NULL CHECK (sport IN ('run', 'strength', 'other')),
  name TEXT,
  description TEXT,
  duration_sec INT,
  distance_m INT,
  avg_hr INT,
  max_hr INT,
  perceived_exertion INT CHECK (perceived_exertion >= 1 AND perceived_exertion <= 10),
  pain_score INT CHECK (pain_score >= 0 AND pain_score <= 10),
  pain_area TEXT,
  strava_activity_id TEXT,
  raw_provider_payload JSONB,
  UNIQUE(user_id, strava_activity_id) WHERE source = 'strava' AND strava_activity_id IS NOT NULL
);

-- Workout sets table (for strength training)
CREATE TABLE workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  set_index INT NOT NULL,
  reps INT,
  weight_kg NUMERIC,
  rir INT,
  note TEXT
);

-- Events table
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  event_type TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  payload JSONB NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_workouts_user_id ON workouts(user_id);
CREATE INDEX idx_workouts_start_time ON workouts(start_time DESC);
CREATE INDEX idx_workouts_strava_activity_id ON workouts(strava_activity_id) WHERE strava_activity_id IS NOT NULL;
CREATE INDEX idx_integrations_user_id ON integrations(user_id);
CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_created_at ON events(created_at DESC);
CREATE INDEX idx_workout_sets_workout_id ON workout_sets(workout_id);
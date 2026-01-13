export type Profile = {
  id: string
  created_at: string
  full_name: string | null
  birth_year: number | null
  sex: string | null
  height_cm: number | null
  weight_kg: number | null
  locale: string
}

export type Integration = {
  id: string
  user_id: string
  provider: 'strava'
  created_at: string
  status: string
  access_token: string | null
  refresh_token_encrypted: string
  expires_at: string
  scope: string | null
  provider_athlete_id: string | null
  last_sync_at: string | null
}

export type Workout = {
  id: string
  user_id: string
  source: 'manual' | 'strava'
  created_at: string
  start_time: string
  sport: 'run' | 'strength' | 'other'
  name: string | null
  description: string | null
  duration_sec: number | null
  distance_m: number | null
  avg_hr: number | null
  max_hr: number | null
  perceived_exertion: number | null
  pain_score: number | null
  pain_area: string | null
  strava_activity_id: string | null
  raw_provider_payload: Record<string, unknown> | null
}

export type WorkoutSet = {
  id: string
  workout_id: string
  exercise_name: string
  set_index: number
  reps: number | null
  weight_kg: number | null
  rir: number | null
  note: string | null
}

export type Event = {
  id: string
  user_id: string
  created_at: string
  event_type: string
  entity_type: string | null
  entity_id: string | null
  payload: Record<string, unknown>
}
'use server'

import { createClient } from '../lib/supabase/server'
import { manualWorkoutSchema } from '../lib/validations'
import { logEvent } from '../lib/events'
import { revalidatePath } from 'next/cache'

export async function createManualWorkout(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }
  
  const rawData = {
    sport: formData.get('sport'),
    start_time: formData.get('start_time'),
    name: formData.get('name') || undefined,
    description: formData.get('description') || undefined,
    duration_sec: formData.get('duration_sec') ? Number(formData.get('duration_sec')) : undefined,
    distance_m: formData.get('distance_m') ? Number(formData.get('distance_m')) : undefined,
    avg_hr: formData.get('avg_hr') ? Number(formData.get('avg_hr')) : undefined,
    max_hr: formData.get('max_hr') ? Number(formData.get('max_hr')) : undefined,
    perceived_exertion: formData.get('perceived_exertion') ? Number(formData.get('perceived_exertion')) : undefined,
    pain_score: formData.get('pain_score') ? Number(formData.get('pain_score')) : undefined,
    pain_area: formData.get('pain_area') || undefined,
  }
  
  const validation = manualWorkoutSchema.safeParse(rawData)
  if (!validation.success) {
    return { error: 'Invalid input', details: validation.error.errors }
  }
  
  const workout = {
    user_id: user.id,
    source: 'manual' as const,
    ...validation.data,
  }
  
  const { data: insertedWorkout, error } = await supabase
    .from('workouts')
    .insert(workout)
    .select()
    .single()
  
  if (error) {
    return { error: error.message }
  }
  
  await logEvent(user.id, 'workout_created', {
    workout_id: insertedWorkout.id,
    source: 'manual',
    sport: workout.sport,
  }, 'workout', insertedWorkout.id)
  
  revalidatePath('/dashboard')
  
  return { data: insertedWorkout }
}
import { z } from 'zod'

export const manualWorkoutSchema = z.object({
  sport: z.enum(['run', 'strength', 'other']),
  start_time: z.string().datetime(),
  name: z.string().optional(),
  description: z.string().optional(),
  duration_sec: z.number().int().positive().optional(),
  distance_m: z.number().int().nonnegative().optional(),
  avg_hr: z.number().int().positive().optional(),
  max_hr: z.number().int().positive().optional(),
  perceived_exertion: z.number().int().min(1).max(10).optional(),
  pain_score: z.number().int().min(0).max(10).optional(),
  pain_area: z.string().optional(),
})

export const profileSchema = z.object({
  full_name: z.string().min(1),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
  sex: z.string().optional(),
  height_cm: z.number().int().positive().optional(),
  weight_kg: z.number().positive().optional(),
  locale: z.string().default('nb'),
})
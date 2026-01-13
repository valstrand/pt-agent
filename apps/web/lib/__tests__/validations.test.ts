import { manualWorkoutSchema, profileSchema } from '../validations'

describe('Validation schemas', () => {
  describe('manualWorkoutSchema', () => {
    it('should validate a valid workout', () => {
      const validWorkout = {
        sport: 'run',
        start_time: '2024-01-15T10:00:00Z',
        name: 'Morning run',
        duration_sec: 3600,
        distance_m: 10000,
        perceived_exertion: 7,
      }
      
      const result = manualWorkoutSchema.safeParse(validWorkout)
      expect(result.success).toBe(true)
    })

    it('should reject invalid sport', () => {
      const invalidWorkout = {
        sport: 'invalid',
        start_time: '2024-01-15T10:00:00Z',
      }
      
      const result = manualWorkoutSchema.safeParse(invalidWorkout)
      expect(result.success).toBe(false)
    })

    it('should reject invalid perceived_exertion range', () => {
      const invalidWorkout = {
        sport: 'run',
        start_time: '2024-01-15T10:00:00Z',
        perceived_exertion: 11, // Should be 1-10
      }
      
      const result = manualWorkoutSchema.safeParse(invalidWorkout)
      expect(result.success).toBe(false)
    })

    it('should reject invalid pain_score range', () => {
      const invalidWorkout = {
        sport: 'run',
        start_time: '2024-01-15T10:00:00Z',
        pain_score: -1, // Should be 0-10
      }
      
      const result = manualWorkoutSchema.safeParse(invalidWorkout)
      expect(result.success).toBe(false)
    })
  })

  describe('profileSchema', () => {
    it('should validate a valid profile', () => {
      const validProfile = {
        full_name: 'John Doe',
        birth_year: 1990,
        height_cm: 180,
        weight_kg: 75.5,
      }
      
      const result = profileSchema.safeParse(validProfile)
      expect(result.success).toBe(true)
    })

    it('should require full_name', () => {
      const invalidProfile = {
        birth_year: 1990,
      }
      
      const result = profileSchema.safeParse(invalidProfile)
      expect(result.success).toBe(false)
    })

    it('should reject invalid birth_year', () => {
      const invalidProfile = {
        full_name: 'John Doe',
        birth_year: 1800, // Too old
      }
      
      const result = profileSchema.safeParse(invalidProfile)
      expect(result.success).toBe(false)
    })
  })
})
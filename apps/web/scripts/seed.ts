/**
 * Seed script for local development
 * Creates example workouts for a user
 * 
 * Usage: npm run db:seed
 * 
 * Requires:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - USER_EMAIL (email of user to seed data for)
 */

import { createServiceClient } from '../lib/supabase/service'

async function seed() {
  const supabase = createServiceClient()
  const userEmail = process.env.USER_EMAIL

  if (!userEmail) {
    console.error('USER_EMAIL environment variable is required')
    process.exit(1)
  }

  // Get user
  const { data: { users }, error: userError } = await supabase.auth.admin.listUsers()
  if (userError) {
    console.error('Error fetching users:', userError)
    process.exit(1)
  }

  const user = users.find(u => u.email === userEmail)
  if (!user) {
    console.error(`User with email ${userEmail} not found`)
    process.exit(1)
  }

  console.log(`Seeding data for user: ${user.email} (${user.id})`)

  // Ensure profile exists
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        full_name: 'Test User',
        birth_year: 1990,
      })

    if (profileError) {
      console.error('Error creating profile:', profileError)
      process.exit(1)
    }
    console.log('Created profile')
  }

  // Create example workouts
  const now = new Date()
  const workouts = [
    {
      user_id: user.id,
      source: 'manual' as const,
      start_time: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
      sport: 'run' as const,
      name: 'Morgenløp',
      description: 'Hyggelig løpetur i solskinn',
      duration_sec: 2400, // 40 minutes
      distance_m: 8000, // 8 km
      avg_hr: 145,
      max_hr: 165,
      perceived_exertion: 6,
    },
    {
      user_id: user.id,
      source: 'manual' as const,
      start_time: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
      sport: 'strength' as const,
      name: 'Bryst og triceps',
      description: 'Benkpress, dips, push-ups',
      duration_sec: 3600, // 60 minutes
      perceived_exertion: 8,
      pain_score: 2,
      pain_area: 'Skulder',
    },
    {
      user_id: user.id,
      source: 'manual' as const,
      start_time: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
      sport: 'run' as const,
      name: 'Intervalløp',
      description: '5x1000m intervaller',
      duration_sec: 2700, // 45 minutes
      distance_m: 12000, // 12 km
      avg_hr: 160,
      max_hr: 180,
      perceived_exertion: 9,
    },
    {
      user_id: user.id,
      source: 'manual' as const,
      start_time: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
      sport: 'other' as const,
      name: 'Yoga',
      description: 'Restorative yoga session',
      duration_sec: 1800, // 30 minutes
      perceived_exertion: 3,
    },
  ]

  const { error: workoutError } = await supabase
    .from('workouts')
    .insert(workouts)

  if (workoutError) {
    console.error('Error creating workouts:', workoutError)
    process.exit(1)
  }

  console.log(`Created ${workouts.length} example workouts`)
  console.log('Seed completed successfully!')
}

seed().catch(console.error)
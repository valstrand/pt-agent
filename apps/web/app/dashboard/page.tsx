import { createClient } from '../../lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardContent from '../../components/DashboardContent'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth')
  }
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  
  if (!profile?.full_name) {
    redirect('/onboarding')
  }
  
  const { data: integration } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'strava')
    .eq('status', 'active')
    .single()
  
  const { data: workouts } = await supabase
    .from('workouts')
    .select('*')
    .eq('user_id', user.id)
    .order('start_time', { ascending: false })
    .limit(20)
  
  return (
    <DashboardContent 
      user={user}
      profile={profile}
      integration={integration}
      workouts={workouts || []}
    />
  )
}
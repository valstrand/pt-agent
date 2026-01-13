import { createClient } from '../../lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingForm from '../../components/OnboardingForm'

export default async function OnboardingPage() {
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
  
  if (profile?.full_name) {
    redirect('/dashboard')
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Velkommen til PT Agent
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Fyll ut din grunnprofil for å komme i gang
          </p>
        </div>
        <OnboardingForm />
      </div>
    </div>
  )
}
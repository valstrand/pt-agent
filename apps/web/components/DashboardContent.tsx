'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { syncStrava } from '../server/actions/strava'
import { useState, useEffect } from 'react'
import type { User } from '@supabase/supabase-js'
import type { Profile, Integration, Workout } from '../types/database'
import { format } from 'date-fns'
import { nb } from 'date-fns/locale'

interface DashboardContentProps {
  user: User
  profile: Profile
  integration: Integration | null
  workouts: Workout[]
}

export default function DashboardContent({ user, profile, integration, workouts }: DashboardContentProps) {
  const router = useRouter()
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('strava_connected') === 'true') {
      setSyncMessage('Strava koblet til!')
      window.history.replaceState({}, '', '/dashboard')
    }
    if (params.get('error')) {
      setSyncMessage(`Feil: ${params.get('error')}`)
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [])

  const handleStravaConnect = () => {
    const clientId = process.env.NEXT_PUBLIC_STRAVA_CLIENT_ID
    if (!clientId) {
      setSyncMessage('Feil: Strava Client ID ikke konfigurert')
      return
    }
    const redirectUri = process.env.NEXT_PUBLIC_STRAVA_REDIRECT_URI || `${window.location.origin}/api/strava/callback`
    const scope = 'activity:read_all'
    
    const authUrl = `https://www.strava.com/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}`
    
    window.location.href = authUrl
  }

  const handleSync = async () => {
    setSyncing(true)
    setSyncMessage(null)
    
    const result = await syncStrava()
    
    if (result.error) {
      setSyncMessage(`Feil: ${result.error}`)
    } else {
      setSyncMessage(`Synkronisert ${result.data?.synced || 0} aktiviteter`)
      router.refresh()
    }
    
    setSyncing(false)
  }

  const handleLogout = async () => {
    const { createClient } = await import('../lib/supabase/client')
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="text-xl font-bold text-gray-900">
                PT Agent
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">{profile.full_name}</span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Logg ut
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Strava Integrasjon
                </h2>
                {integration ? (
                  <div className="space-y-4">
                    <div className="text-sm text-gray-600">
                      Status: <span className="text-green-600 font-medium">Koblet til</span>
                    </div>
                    {integration.last_sync_at && (
                      <div className="text-sm text-gray-600">
                        Sist synkronisert: {format(new Date(integration.last_sync_at), 'd. MMM yyyy, HH:mm', { locale: nb })}
                      </div>
                    )}
                    <button
                      onClick={handleSync}
                      disabled={syncing}
                      className="w-full mt-4 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                    >
                      {syncing ? 'Synkroniserer...' : 'Synkroniser Strava'}
                    </button>
                    {syncMessage && (
                      <div className={`text-sm ${syncMessage.startsWith('Feil') ? 'text-red-600' : 'text-green-600'}`}>
                        {syncMessage}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={handleStravaConnect}
                    className="w-full mt-4 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    Koble til Strava
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Manuell Logging
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Logg en treningsøkt manuelt
                </p>
                <Link
                  href="/workouts/new"
                  className="w-full mt-4 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Logg ny økt
                </Link>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Siste treningsøkter
              </h2>
              {workouts.length === 0 ? (
                <p className="text-sm text-gray-600">Ingen treningsøkter ennå</p>
              ) : (
                <div className="overflow-hidden">
                  <ul className="divide-y divide-gray-200">
                    {workouts.map((workout) => (
                      <li key={workout.id}>
                        <Link
                          href={`/workouts/${workout.id}`}
                          className="block hover:bg-gray-50 px-4 py-4 sm:px-6"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-indigo-600 truncate">
                                {workout.name || `${workout.sport} - ${format(new Date(workout.start_time), 'd. MMM yyyy', { locale: nb })}`}
                              </p>
                              <p className="mt-1 text-sm text-gray-500">
                                {format(new Date(workout.start_time), 'd. MMM yyyy, HH:mm', { locale: nb })} • {workout.source === 'strava' ? 'Strava' : 'Manuell'}
                                {workout.distance_m && ` • ${(workout.distance_m / 1000).toFixed(2)} km`}
                                {workout.duration_sec && ` • ${Math.floor(workout.duration_sec / 60)} min`}
                              </p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
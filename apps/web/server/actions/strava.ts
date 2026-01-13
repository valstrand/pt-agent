'use server'

import { createClient } from '../lib/supabase/server'
import { createServiceClient } from '../lib/supabase/service'
import { encrypt, decrypt } from '../lib/crypto'
import { logEvent } from '../lib/events'
import { revalidatePath } from 'next/cache'

const STRAVA_API_BASE = 'https://www.strava.com/api/v3'

interface StravaTokenResponse {
  access_token: string
  refresh_token: string
  expires_at: number
  athlete: {
    id: number
  }
}

interface StravaActivity {
  id: number
  name: string
  distance: number
  moving_time: number
  elapsed_time: number
  start_date: string
  sport_type: string
  average_heartrate: number | null
  max_heartrate: number | null
  description: string | null
}

async function refreshStravaToken(integrationId: string, refreshTokenEncrypted: string): Promise<{ access_token: string; expires_at: number } | null> {
  const supabase = createServiceClient()
  
  const refreshToken = await decrypt(refreshTokenEncrypted)
  
  const response = await fetch(`${STRAVA_API_BASE}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  })
  
  if (!response.ok) {
    const error = await response.text()
    console.error('Token refresh failed:', error)
    return null
  }
  
  const data: StravaTokenResponse = await response.json()
  
  const newRefreshTokenEncrypted = await encrypt(data.refresh_token)
  const expiresAt = new Date(data.expires_at * 1000).toISOString()
  
  await supabase
    .from('integrations')
    .update({
      access_token: data.access_token,
      refresh_token_encrypted: newRefreshTokenEncrypted,
      expires_at: expiresAt,
    })
    .eq('id', integrationId)
  
  return {
    access_token: data.access_token,
    expires_at: data.expires_at,
  }
}

async function getValidAccessToken(integration: { id: string; access_token: string | null; refresh_token_encrypted: string; expires_at: string }): Promise<string | null> {
  const expiresAt = new Date(integration.expires_at)
  const now = new Date()
  
  // Refresh if token expires in less than 5 minutes
  if (expiresAt.getTime() - now.getTime() < 5 * 60 * 1000) {
    const refreshed = await refreshStravaToken(integration.id, integration.refresh_token_encrypted)
    if (!refreshed) {
      return null
    }
    return refreshed.access_token
  }
  
  return integration.access_token
}

export async function handleStravaCallback(code: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }
  
  const redirectUri = process.env.STRAVA_REDIRECT_URI || process.env.NEXT_PUBLIC_STRAVA_REDIRECT_URI || `${process.env.APP_BASE_URL || 'http://localhost:3000'}/api/strava/callback`
  
  const tokenResponse = await fetch(`${STRAVA_API_BASE}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  })
  
  if (!tokenResponse.ok) {
    const error = await tokenResponse.text()
    return { error: `Token exchange failed: ${error}` }
  }
  
  const tokenData: StravaTokenResponse = await tokenResponse.json()
  
  const refreshTokenEncrypted = await encrypt(tokenData.refresh_token)
  const expiresAt = new Date(tokenData.expires_at * 1000).toISOString()
  
  const { data: integration, error } = await supabase
    .from('integrations')
    .upsert({
      user_id: user.id,
      provider: 'strava',
      access_token: tokenData.access_token,
      refresh_token_encrypted: refreshTokenEncrypted,
      expires_at: expiresAt,
      status: 'active',
      provider_athlete_id: tokenData.athlete.id.toString(),
    }, {
      onConflict: 'user_id,provider',
    })
    .select()
    .single()
  
  if (error) {
    return { error: error.message }
  }
  
  await logEvent(user.id, 'integration_connected', {
    provider: 'strava',
    integration_id: integration.id,
  }, 'integration', integration.id)
  
  revalidatePath('/dashboard')
  
  return { data: integration }
}

export async function syncStrava() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }
  
  const { data: integration, error: integrationError } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'strava')
    .eq('status', 'active')
    .single()
  
  if (integrationError || !integration) {
    return { error: 'Strava integration not found' }
  }
  
  const accessToken = await getValidAccessToken(integration)
  if (!accessToken) {
    return { error: 'Failed to get valid access token' }
  }
  
  const after = integration.last_sync_at 
    ? Math.floor(new Date(integration.last_sync_at).getTime() / 1000)
    : Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000) // Default to 30 days ago
  
  let page = 1
  let allActivities: StravaActivity[] = []
  let hasMore = true
  
  while (hasMore) {
    const response = await fetch(
      `${STRAVA_API_BASE}/athlete/activities?after=${after}&page=${page}&per_page=200`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    )
    
    if (response.status === 429) {
      await logEvent(user.id, 'strava_rate_limited', {
        integration_id: integration.id,
      })
      return { error: 'Rate limited by Strava. Please try again later.' }
    }
    
    if (!response.ok) {
      const error = await response.text()
      await logEvent(user.id, 'strava_sync_error', {
        integration_id: integration.id,
        error: error,
      })
      return { error: `Failed to fetch activities: ${error}` }
    }
    
    const activities: StravaActivity[] = await response.json()
    
    if (activities.length === 0) {
      hasMore = false
    } else {
      allActivities = allActivities.concat(activities)
      page++
      
      // Strava rate limit: 600 requests per 15 minutes, 30,000 per day
      // Be conservative and limit to 10 pages per sync
      if (page > 10) {
        hasMore = false
      }
    }
  }
  
  // Map Strava sport types to our sport types
  function mapStravaSportType(stravaSportType: string): 'run' | 'strength' | 'other' {
    // Strava sport types that map to 'run'
    const runTypes = ['Run', 'TrailRun', 'VirtualRun', 'Treadmill']
    if (runTypes.includes(stravaSportType)) {
      return 'run'
    }
    
    // Strava sport types that map to 'strength'
    const strengthTypes = ['WeightTraining', 'Crossfit', 'Workout']
    if (strengthTypes.includes(stravaSportType)) {
      return 'strength'
    }
    
    // Everything else maps to 'other'
    return 'other'
  }
  
  // Map Strava activities to workouts
  const workoutsToInsert = allActivities
    .map(activity => ({
      user_id: user.id,
      source: 'strava' as const,
      start_time: activity.start_date,
      sport: mapStravaSportType(activity.sport_type),
      name: activity.name,
      description: activity.description,
      duration_sec: activity.moving_time || activity.elapsed_time,
      distance_m: activity.distance || null,
      avg_hr: activity.average_heartrate || null,
      max_hr: activity.max_heartrate || null,
      strava_activity_id: activity.id.toString(),
      raw_provider_payload: activity,
    }))
  
  if (workoutsToInsert.length === 0) {
    await supabase
      .from('integrations')
      .update({ last_sync_at: new Date().toISOString() })
      .eq('id', integration.id)
    
    revalidatePath('/dashboard')
    return { data: { synced: 0 } }
  }
  
  // Insert workouts, ignoring duplicates
  // Use insert with ignoreDuplicates to avoid errors on duplicate strava_activity_id
  const { error: insertError } = await supabase
    .from('workouts')
    .upsert(workoutsToInsert, {
      onConflict: 'user_id,strava_activity_id',
      ignoreDuplicates: true,
    })
  
  if (insertError) {
    await logEvent(user.id, 'strava_sync_error', {
      integration_id: integration.id,
      error: insertError.message,
    })
    return { error: insertError.message }
  }
  
  // Update last_sync_at
  await supabase
    .from('integrations')
    .update({ last_sync_at: new Date().toISOString() })
    .eq('id', integration.id)
  
  await logEvent(user.id, 'strava_synced', {
    integration_id: integration.id,
    count: workoutsToInsert.length,
  })
  
  revalidatePath('/dashboard')
  
  return { data: { synced: workoutsToInsert.length } }
}
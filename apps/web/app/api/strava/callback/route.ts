import { NextRequest, NextResponse } from 'next/server'
import { handleStravaCallback } from '../../../server/actions/strava'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(new URL(`/dashboard?error=${encodeURIComponent(error)}`, request.url))
  }

  if (!code) {
    return NextResponse.redirect(new URL('/dashboard?error=missing_code', request.url))
  }

  const result = await handleStravaCallback(code)

  if (result.error) {
    return NextResponse.redirect(new URL(`/dashboard?error=${encodeURIComponent(result.error)}`, request.url))
  }

  return NextResponse.redirect(new URL('/dashboard?strava_connected=true', request.url))
}
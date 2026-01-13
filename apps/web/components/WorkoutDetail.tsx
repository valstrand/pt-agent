'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { nb } from 'date-fns/locale'
import type { Workout } from '../types/database'

interface WorkoutDetailProps {
  workout: Workout
}

export default function WorkoutDetail({ workout }: WorkoutDetailProps) {
  const [showRawPayload, setShowRawPayload] = useState(false)

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {workout.name || `${workout.sport} - ${format(new Date(workout.start_time), 'd. MMM yyyy', { locale: nb })}`}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {format(new Date(workout.start_time), 'd. MMM yyyy, HH:mm', { locale: nb })} • {workout.source === 'strava' ? 'Strava' : 'Manuell'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-medium text-gray-500">Sport</dt>
          <dd className="mt-1 text-sm text-gray-900 capitalize">{workout.sport}</dd>
        </div>

        {workout.duration_sec && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Varighet</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {Math.floor(workout.duration_sec / 60)} minutter
            </dd>
          </div>
        )}

        {workout.distance_m && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Distanse</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {(workout.distance_m / 1000).toFixed(2)} km
            </dd>
          </div>
        )}

        {workout.avg_hr && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Gjennomsnittlig puls</dt>
            <dd className="mt-1 text-sm text-gray-900">{workout.avg_hr} bpm</dd>
          </div>
        )}

        {workout.max_hr && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Maks puls</dt>
            <dd className="mt-1 text-sm text-gray-900">{workout.max_hr} bpm</dd>
          </div>
        )}

        {workout.perceived_exertion && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Opplevd anstrengelse</dt>
            <dd className="mt-1 text-sm text-gray-900">{workout.perceived_exertion}/10</dd>
          </div>
        )}

        {workout.pain_score !== null && workout.pain_score !== undefined && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Smerte</dt>
            <dd className="mt-1 text-sm text-gray-900">{workout.pain_score}/10</dd>
          </div>
        )}

        {workout.pain_area && (
          <div>
            <dt className="text-sm font-medium text-gray-500">Smerteområde</dt>
            <dd className="mt-1 text-sm text-gray-900">{workout.pain_area}</dd>
          </div>
        )}

        {workout.description && (
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-gray-500">Beskrivelse</dt>
            <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{workout.description}</dd>
          </div>
        )}
      </div>

      {workout.source === 'strava' && workout.raw_provider_payload && (
        <div className="mt-8 pt-8 border-t border-gray-200">
          <button
            onClick={() => setShowRawPayload(!showRawPayload)}
            className="text-sm text-indigo-600 hover:text-indigo-500"
          >
            {showRawPayload ? 'Skjul' : 'Vis'} raw Strava data
          </button>
          {showRawPayload && (
            <pre className="mt-4 p-4 bg-gray-100 rounded-md overflow-auto text-xs">
              {JSON.stringify(workout.raw_provider_payload, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
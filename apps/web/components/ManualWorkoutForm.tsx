'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createManualWorkout } from '../server/actions/workouts'

export default function ManualWorkoutForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [sport, setSport] = useState<'run' | 'strength' | 'other'>('run')
  const [startTime, setStartTime] = useState(() => {
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    return now.toISOString().slice(0, 16)
  })
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationSec, setDurationSec] = useState('')
  const [distanceM, setDistanceM] = useState('')
  const [avgHr, setAvgHr] = useState('')
  const [maxHr, setMaxHr] = useState('')
  const [perceivedExertion, setPerceivedExertion] = useState('')
  const [painScore, setPainScore] = useState('')
  const [painArea, setPainArea] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('sport', sport)
    formData.append('start_time', new Date(startTime).toISOString())
    if (name) formData.append('name', name)
    if (description) formData.append('description', description)
    if (durationSec) formData.append('duration_sec', durationSec)
    if (distanceM) formData.append('distance_m', distanceM)
    if (avgHr) formData.append('avg_hr', avgHr)
    if (maxHr) formData.append('max_hr', maxHr)
    if (perceivedExertion) formData.append('perceived_exertion', perceivedExertion)
    if (painScore) formData.append('pain_score', painScore)
    if (painArea) formData.append('pain_area', painArea)

    const result = await createManualWorkout(formData)
    
    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="sport" className="block text-sm font-medium text-gray-700">
            Sport *
          </label>
          <select
            id="sport"
            name="sport"
            required
            value={sport}
            onChange={(e) => setSport(e.target.value as 'run' | 'strength' | 'other')}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          >
            <option value="run">Løp</option>
            <option value="strength">Styrke</option>
            <option value="other">Annet</option>
          </select>
        </div>

        <div>
          <label htmlFor="start_time" className="block text-sm font-medium text-gray-700">
            Starttid *
          </label>
          <input
            id="start_time"
            name="start_time"
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Navn (valgfritt)
          </label>
          <input
            id="name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Beskrivelse (valgfritt)
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        {sport === 'run' && (
          <>
            <div>
              <label htmlFor="distance_m" className="block text-sm font-medium text-gray-700">
                Distanse (meter)
              </label>
              <input
                id="distance_m"
                name="distance_m"
                type="number"
                min="0"
                value={distanceM}
                onChange={(e) => setDistanceM(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="duration_sec" className="block text-sm font-medium text-gray-700">
            Varighet (sekunder)
          </label>
          <input
            id="duration_sec"
            name="duration_sec"
            type="number"
            min="1"
            value={durationSec}
            onChange={(e) => setDurationSec(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="avg_hr" className="block text-sm font-medium text-gray-700">
            Gjennomsnittlig puls
          </label>
          <input
            id="avg_hr"
            name="avg_hr"
            type="number"
            min="1"
            value={avgHr}
            onChange={(e) => setAvgHr(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="max_hr" className="block text-sm font-medium text-gray-700">
            Maks puls
          </label>
          <input
            id="max_hr"
            name="max_hr"
            type="number"
            min="1"
            value={maxHr}
            onChange={(e) => setMaxHr(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="perceived_exertion" className="block text-sm font-medium text-gray-700">
            Opplevd anstrengelse (1-10)
          </label>
          <input
            id="perceived_exertion"
            name="perceived_exertion"
            type="number"
            min="1"
            max="10"
            value={perceivedExertion}
            onChange={(e) => setPerceivedExertion(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="pain_score" className="block text-sm font-medium text-gray-700">
            Smerte (0-10)
          </label>
          <input
            id="pain_score"
            name="pain_score"
            type="number"
            min="0"
            max="10"
            value={painScore}
            onChange={(e) => setPainScore(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="pain_area" className="block text-sm font-medium text-gray-700">
            Smerteområde
          </label>
          <input
            id="pain_area"
            name="pain_area"
            type="text"
            value={painArea}
            onChange={(e) => setPainArea(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="text-red-600 text-sm">{error}</div>
      )}

      <div className="flex justify-end space-x-3">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Avbryt
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Lagrer...' : 'Lagre økt'}
        </button>
      </div>
    </form>
  )
}
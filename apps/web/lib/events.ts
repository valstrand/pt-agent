import { createServiceClient } from './supabase/service'
import type { Event } from '../types/database'

export async function logEvent(
  userId: string,
  eventType: string,
  payload: Record<string, unknown>,
  entityType?: string,
  entityId?: string
): Promise<void> {
  const supabase = createServiceClient()
  
  const event: Omit<Event, 'id' | 'created_at'> = {
    user_id: userId,
    event_type: eventType,
    entity_type: entityType || null,
    entity_id: entityId || null,
    payload,
  }
  
  const { error } = await supabase.from('events').insert(event)
  
  if (error) {
    console.error('Failed to log event:', error)
    // Don't throw - event logging should not break the main flow
  }
}
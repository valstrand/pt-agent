'use server'

import { createClient } from '../lib/supabase/server'
import { profileSchema } from '../lib/validations'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }
  
  const rawData = {
    full_name: formData.get('full_name'),
    birth_year: formData.get('birth_year') ? Number(formData.get('birth_year')) : undefined,
    sex: formData.get('sex') || undefined,
    height_cm: formData.get('height_cm') ? Number(formData.get('height_cm')) : undefined,
    weight_kg: formData.get('weight_kg') ? Number(formData.get('weight_kg')) : undefined,
    locale: formData.get('locale') || 'nb',
  }
  
  const validation = profileSchema.safeParse(rawData)
  if (!validation.success) {
    return { error: 'Invalid input', details: validation.error.errors }
  }
  
  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      ...validation.data,
    })
  
  if (error) {
    return { error: error.message }
  }
  
  revalidatePath('/dashboard')
  
  return { success: true }
}
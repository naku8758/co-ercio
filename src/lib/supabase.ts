import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isDemo = !url || !key || url.includes('TU-PROYECTO')

export const sb: SupabaseClient | null =
  url && key && !url.includes('TU-PROYECTO')
    ? createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
        },
        global: {
          headers: { 'x-application-name': 'co-ercio' },
        },
      })
    : null

export function requireClient(): SupabaseClient {
  if (!sb) throw new Error('Supabase no está configurado.')
  return sb
}

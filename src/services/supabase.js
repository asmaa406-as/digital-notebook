import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

// null when the env vars are missing; App shows a clear message in that case.
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey)
  : null

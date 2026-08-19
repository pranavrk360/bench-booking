import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase configuration. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.',
  )
}

try {
  new URL(supabaseUrl)
} catch {
  throw new Error('Invalid VITE_SUPABASE_URL. Enter the Project URL from the Supabase dashboard.')
}

/**
 * Shared browser client for future Supabase-backed repositories.
 * The application continues to use MockBookingRepository during Phase 1.
 */
export const supabase = createClient(supabaseUrl, supabasePublishableKey)

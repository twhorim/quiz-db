import { createClient } from '@supabase/supabase-js'
import { config } from '../config'

/**
 * Returns effective Supabase URL and Key (prioritizing custom teacher input in localStorage, then config/env)
 */
export function getSupabaseCredentials() {
  let url =
    localStorage.getItem('teacher_supabase_url') ||
    config.supabaseUrl ||
    ''

  const key =
    localStorage.getItem('teacher_supabase_key') ||
    config.supabaseAnonKey ||
    ''

  url = url.trim()
  if (url.endsWith('/rest/v1/')) {
    url = url.replace(/\/rest\/v1\/?$/, '')
  } else if (url.endsWith('/rest/v1')) {
    url = url.replace(/\/rest\/v1$/, '')
  }
  if (url.endsWith('/')) {
    url = url.slice(0, -1)
  }

  return { url, key: key.trim() }
}

/**
 * Checks if Supabase has valid-looking credentials
 */
export function isSupabaseConfigured() {
  const { url, key } = getSupabaseCredentials()
  return Boolean(
    url &&
    key &&
    url.startsWith('https://') &&
    url.includes('.supabase.co') &&
    key.length > 20
  )
}

let clientInstance = null
let lastUrl = ''
let lastKey = ''

/**
 * Returns singleton Supabase client or null
 */
export function getSupabaseClient() {
  const { url, key } = getSupabaseCredentials()

  if (!url || !key || !isSupabaseConfigured()) {
    return null
  }

  if (clientInstance && lastUrl === url && lastKey === key) {
    return clientInstance
  }

  try {
    clientInstance = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
    lastUrl = url
    lastKey = key
    return clientInstance
  } catch (err) {
    console.error('Supabase client initialization error:', err)
    return null
  }
}

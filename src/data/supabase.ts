import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * The two public build settings (MCD D5). Both are safe in a browser: the
 * database's own rules guard every row. The secret key never comes here.
 */
export interface SupabaseConfig {
  readonly url: string
  readonly publishableKey: string
}

type Env = Readonly<Record<string, string | boolean | undefined>>

/** A publishable key never starts like a secret one; refuse a pasted secret. */
const SECRET_PREFIXES = ['sb_secret_'] as const

/**
 * Reads the settings from the build's environment. A missing value, or a
 * secret key pasted by mistake, gives `null`, and the app says sign-in is not
 * set up instead of failing somewhere later.
 */
export function readConfig(env: Env): SupabaseConfig | null {
  const url = env['VITE_SUPABASE_URL']
  const key = env['VITE_SUPABASE_PUBLISHABLE_KEY']

  if (typeof url !== 'string' || typeof key !== 'string') {
    return null
  }

  const trimmedUrl = url.trim()
  const trimmedKey = key.trim()

  if (!/^https:\/\/\S+$/.test(trimmedUrl) || trimmedKey === '') {
    return null
  }

  if (SECRET_PREFIXES.some((prefix) => trimmedKey.startsWith(prefix))) {
    return null
  }

  return { url: trimmedUrl, publishableKey: trimmedKey }
}

let client: SupabaseClient | null | undefined

/**
 * The one client for the page, made on first use. `null` when the build has
 * no settings (local development without them, or a misconfigured preview).
 */
export function getClient(): SupabaseClient | null {
  if (client !== undefined) {
    return client
  }

  const config = readConfig(import.meta.env)

  client =
    config === null
      ? null
      : createClient(config.url, config.publishableKey, {
          auth: {
            // The code comes back in the query and is swapped for a session
            // here, so no token ever sits in the address bar.
            flowType: 'pkce',
            detectSessionInUrl: true,
            persistSession: true,
            autoRefreshToken: true,
          },
        })

  return client
}

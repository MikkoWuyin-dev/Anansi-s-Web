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

/** Why the build's settings can't be used. Names the check, never a value. */
export type ConfigProblem = 'url-missing' | 'url-not-https' | 'key-missing' | 'key-secret'

/**
 * Checks the settings from the build's environment. A missing value, or a
 * secret key pasted by mistake, is a problem, and the app says sign-in is not
 * set up (and which check failed) instead of failing somewhere later.
 */
export function checkConfig(env: Env): SupabaseConfig | ConfigProblem {
  const url = env['VITE_SUPABASE_URL']
  const key = env['VITE_SUPABASE_PUBLISHABLE_KEY']
  const trimmedUrl = typeof url === 'string' ? url.trim() : ''
  const trimmedKey = typeof key === 'string' ? key.trim() : ''

  if (trimmedUrl === '') {
    return 'url-missing'
  }

  if (!/^https:\/\/\S+$/.test(trimmedUrl)) {
    return 'url-not-https'
  }

  if (trimmedKey === '') {
    return 'key-missing'
  }

  if (SECRET_PREFIXES.some((prefix) => trimmedKey.startsWith(prefix))) {
    return 'key-secret'
  }

  return { url: trimmedUrl, publishableKey: trimmedKey }
}

/** The usable settings, or `null` when any check fails. */
export function readConfig(env: Env): SupabaseConfig | null {
  const result = checkConfig(env)

  return typeof result === 'string' ? null : result
}

/** Which check this build's settings fail, or `null` when they pass. */
export function configProblem(): ConfigProblem | null {
  const result = checkConfig(import.meta.env)

  return typeof result === 'string' ? result : null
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

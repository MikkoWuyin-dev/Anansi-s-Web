import type { SupabaseClient } from '@supabase/supabase-js'

/** The member row `join_challenge()` returns (MCD §4). */
export interface Member {
  readonly user_id: string
  readonly email: string
  readonly display_name: string
  readonly niche: string
}

/**
 * Why the database refused, read from its `anansi:<reason>` message
 * (`supabase/README.md`). Anything else is `unreachable`: the network, an
 * outage, or a message this build does not know.
 */
export type Refusal = 'not_invited' | 'google_only' | 'signed_out' | 'unreachable'

export type JoinResult =
  | { readonly ok: true; readonly member: Member }
  | { readonly ok: false; readonly refusal: Refusal }

const KNOWN: readonly Refusal[] = ['not_invited', 'google_only', 'signed_out']

/** Reads the reason out of a database error message, if it carries one. */
export function refusalOf(message: unknown): Refusal {
  if (typeof message !== 'string') {
    return 'unreachable'
  }

  const match = /anansi:([a-z_]+)/.exec(message)
  const reason = match?.[1]

  return KNOWN.find((known) => known === reason) ?? 'unreachable'
}

function isMember(value: unknown): value is Member {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const row = value as Record<string, unknown>

  return (
    typeof row['user_id'] === 'string' &&
    typeof row['email'] === 'string' &&
    typeof row['display_name'] === 'string' &&
    typeof row['niche'] === 'string'
  )
}

/**
 * Becomes a member, or finds the member row made on an earlier sign-in. The
 * database decides (rule 1); this only reports what it said.
 */
export async function joinChallenge(client: SupabaseClient): Promise<JoinResult> {
  try {
    const { data, error } = await client.rpc('join_challenge')

    if (error !== null) {
      return { ok: false, refusal: refusalOf(error.message) }
    }

    return isMember(data) ? { ok: true, member: data } : { ok: false, refusal: 'unreachable' }
  } catch {
    return { ok: false, refusal: 'unreachable' }
  }
}

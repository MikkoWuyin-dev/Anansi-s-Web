import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'

import { joinChallenge, refusalOf } from '@/data/members'

const MEMBER = {
  user_id: 'u1',
  email: 'peace@example.com',
  display_name: 'Peace',
  niche: 'Emotions, healing and the heart',
}

/** A stand-in with only the one call the gate makes. */
function clientAnswering(answer: () => Promise<{ data: unknown; error: { message: string } | null }>) {
  const calls: string[] = []
  const client = {
    rpc: (name: string) => {
      calls.push(name)
      return answer()
    },
  } as unknown as SupabaseClient

  return { client, calls }
}

describe('reading a refusal', () => {
  it('finds the reason the database raised', () => {
    expect(refusalOf('anansi:not_invited')).toBe('not_invited')
    expect(refusalOf('anansi:google_only')).toBe('google_only')
    expect(refusalOf('anansi:signed_out')).toBe('signed_out')
  })

  it('treats anything else as the challenge being out of reach', () => {
    expect(refusalOf('anansi:deck_empty')).toBe('unreachable')
    expect(refusalOf('Failed to fetch')).toBe('unreachable')
    expect(refusalOf(undefined)).toBe('unreachable')
  })
})

describe('joining the challenge', () => {
  it('asks the database through join_challenge and returns the member', async () => {
    const { client, calls } = clientAnswering(async () => ({ data: MEMBER, error: null }))

    await expect(joinChallenge(client)).resolves.toEqual({ ok: true, member: MEMBER })
    expect(calls).toEqual(['join_challenge'])
  })

  it('reports an uninvited email as not invited', async () => {
    const { client } = clientAnswering(async () => ({
      data: null,
      error: { message: 'anansi:not_invited' },
    }))

    await expect(joinChallenge(client)).resolves.toEqual({ ok: false, refusal: 'not_invited' })
  })

  it('reports a thrown network error or an odd answer as unreachable', async () => {
    const thrown = clientAnswering(async () => {
      throw new TypeError('Failed to fetch')
    })
    const odd = clientAnswering(async () => ({ data: { user_id: 1 }, error: null }))

    await expect(joinChallenge(thrown.client)).resolves.toEqual({ ok: false, refusal: 'unreachable' })
    await expect(joinChallenge(odd.client)).resolves.toEqual({ ok: false, refusal: 'unreachable' })
  })
})

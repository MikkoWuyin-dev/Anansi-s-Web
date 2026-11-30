import { describe, expect, it } from 'vitest'

import {
  gateScreen,
  gateState,
  hasSignInError,
  withoutSignInError,
  type GateInputs,
} from '@/app/gate'

const MEMBER = {
  user_id: 'u1',
  email: 'peace@example.com',
  display_name: 'Peace',
  niche: 'Emotions, healing and the heart',
}

const BASE: GateInputs = {
  configProblem: null,
  user: { id: 'u1', email: 'peace@example.com' },
  join: 'pending',
  redirecting: false,
  signInFailed: false,
}

describe('the gate state', () => {
  it('says sign-in is not set up, and which check failed, when the settings fail', () => {
    expect(gateState({ ...BASE, configProblem: 'key-missing' })).toEqual({
      kind: 'unconfigured',
      problem: 'key-missing',
    })
  })

  it('waits while the saved session is read, then while the invite is checked', () => {
    expect(gateState({ ...BASE, user: undefined }).kind).toBe('checking')
    expect(gateState(BASE).kind).toBe('joining')
  })

  it('asks a signed-out person to sign in, remembering a failed trip to Google', () => {
    expect(gateState({ ...BASE, user: null, signInFailed: true })).toEqual({
      kind: 'signed-out',
      redirecting: false,
      failed: true,
    })
  })

  it('lets a member through only on the database saying yes', () => {
    expect(gateState({ ...BASE, join: { ok: true, member: MEMBER } })).toEqual({
      kind: 'member',
      member: MEMBER,
    })
  })

  it('refuses with the reason and the email that was refused', () => {
    expect(gateState({ ...BASE, join: { ok: false, refusal: 'not_invited' } })).toEqual({
      kind: 'refused',
      refusal: 'not_invited',
      email: 'peace@example.com',
    })
  })

  it('starts again when the session ran out before the database answered', () => {
    expect(gateState({ ...BASE, join: { ok: false, refusal: 'signed_out' } }).kind).toBe('signed-out')
  })
})

describe('the gate screens', () => {
  it('offers Google sign-in as the one yellow action', () => {
    const screen = gateScreen({ kind: 'signed-out', redirecting: false, failed: false })

    expect(screen.primary).toEqual({ label: 'Continue with Google', intent: 'sign-in' })
    expect(screen.secondary).toBeNull()
    expect(screen.note).toContain('invite-only')
    expect(screen.status).toBeNull()
  })

  it('holds the button while Google opens, and says when sign-in did not finish', () => {
    expect(gateScreen({ kind: 'signed-out', redirecting: true, failed: false }).primary).toEqual({
      label: 'Opening Google…',
      intent: 'sign-in',
      disabled: true,
    })
    expect(gateScreen({ kind: 'signed-out', redirecting: false, failed: true }).status).toContain(
      'didn’t finish',
    )
  })

  it('names the refused email and offers another account or signing out', () => {
    const screen = gateScreen({ kind: 'refused', refusal: 'not_invited', email: 'stranger@example.com' })

    expect(screen.note).toContain('stranger@example.com')
    expect(screen.primary?.intent).toBe('switch-account')
    expect(screen.secondary?.intent).toBe('sign-out')
  })

  it('offers a retry when the challenge cannot be reached', () => {
    const screen = gateScreen({ kind: 'refused', refusal: 'unreachable', email: 'peace@example.com' })

    expect(screen.primary?.intent).toBe('retry')
    expect(screen.secondary?.intent).toBe('sign-out')
  })

  it('shows only a status line while it checks', () => {
    for (const kind of ['checking', 'joining'] as const) {
      const screen = gateScreen({ kind })

      expect(screen.hero).toBeNull()
      expect(screen.primary).toBeNull()
      expect(screen.status).not.toBeNull()
    }
  })
})

describe('the not-set-up screen', () => {
  it('names the failed setting and never a value', () => {
    expect(gateScreen({ kind: 'unconfigured', problem: 'url-missing' }).note).toContain('no VITE_SUPABASE_URL')
    expect(gateScreen({ kind: 'unconfigured', problem: 'url-not-https' }).note).toContain('https://')
    expect(gateScreen({ kind: 'unconfigured', problem: 'key-missing' }).note).toContain(
      'no VITE_SUPABASE_PUBLISHABLE_KEY',
    )
    expect(gateScreen({ kind: 'unconfigured', problem: 'key-secret' }).note).toContain('secret key')
  })
})

describe('a failed trip to Google', () => {
  it('is spotted in the query or the hash', () => {
    expect(hasSignInError('https://a.app/?error=access_denied&error_description=No')).toBe(true)
    expect(hasSignInError('https://a.app/#error=server_error')).toBe(true)
    expect(hasSignInError('https://a.app/?code=abc')).toBe(false)
  })

  it('is taken out of the address, leaving everything else', () => {
    expect(withoutSignInError('https://a.app/?error=access_denied&error_description=No&keep=1')).toBe(
      'https://a.app/?keep=1',
    )
    expect(withoutSignInError('https://a.app/#error=server_error&error_code=500')).toBe('https://a.app/')
  })
})

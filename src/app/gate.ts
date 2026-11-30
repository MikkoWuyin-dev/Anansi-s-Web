import type { JoinResult, Member, Refusal } from '@/data/members'
import type { ConfigProblem } from '@/data/supabase'

/**
 * The invite gate (spec 0014, Phase 4). Everything here is pure: the screen
 * component feeds in what Supabase said, and these functions decide what the
 * person sees. The database decides who is invited; the gate only explains.
 */

/** Who the browser is signed in as, if anyone. */
export interface SignedInUser {
  readonly id: string
  readonly email: string
}

export interface GateInputs {
  /** `null` when the build's Supabase settings pass every check. */
  readonly configProblem: ConfigProblem | null
  /** `undefined` while the saved session is still being read. */
  readonly user: SignedInUser | null | undefined
  /** The answer to `join_challenge()` for this user, `pending` while asked. */
  readonly join: JoinResult | 'pending'
  /** The Google page is opening. */
  readonly redirecting: boolean
  /** The last trip to Google came back without a session. */
  readonly signInFailed: boolean
}

export type GateState =
  | { readonly kind: 'unconfigured'; readonly problem: ConfigProblem }
  | { readonly kind: 'checking' }
  | { readonly kind: 'signed-out'; readonly redirecting: boolean; readonly failed: boolean }
  | { readonly kind: 'joining' }
  | {
      readonly kind: 'refused'
      readonly refusal: Exclude<Refusal, 'signed_out'>
      readonly email: string
    }
  | { readonly kind: 'member'; readonly member: Member }

export function gateState(inputs: GateInputs): GateState {
  if (inputs.configProblem !== null) {
    return { kind: 'unconfigured', problem: inputs.configProblem }
  }

  if (inputs.user === undefined) {
    return { kind: 'checking' }
  }

  if (inputs.user === null) {
    return { kind: 'signed-out', redirecting: inputs.redirecting, failed: inputs.signInFailed }
  }

  if (inputs.join === 'pending') {
    return { kind: 'joining' }
  }

  if (inputs.join.ok) {
    return { kind: 'member', member: inputs.join.member }
  }

  // The session ran out between reading it and asking: start again.
  if (inputs.join.refusal === 'signed_out') {
    return { kind: 'signed-out', redirecting: inputs.redirecting, failed: false }
  }

  return { kind: 'refused', refusal: inputs.join.refusal, email: inputs.user.email }
}

/** What a button on a gate screen does. */
export type GateIntent = 'sign-in' | 'switch-account' | 'retry' | 'sign-out'

export interface GateButton {
  readonly label: string
  readonly intent: GateIntent
  readonly disabled?: boolean
}

/** A gate screen: a heading, a line under it, and at most two buttons. */
export interface GateScreen {
  readonly hero: string | null
  readonly note: string | null
  /** Read out by screen readers when it changes. */
  readonly status: string | null
  readonly primary: GateButton | null
  readonly secondary: GateButton | null
}

/** Which build setting failed, in words. Never shows a value. */
const PROBLEM_NOTES: Readonly<Record<ConfigProblem, string>> = {
  'url-missing': 'This build has no VITE_SUPABASE_URL setting.',
  'url-not-https': 'This build\u2019s VITE_SUPABASE_URL doesn\u2019t start with https://.',
  'key-missing': 'This build has no VITE_SUPABASE_PUBLISHABLE_KEY setting.',
  'key-secret': 'This build\u2019s VITE_SUPABASE_PUBLISHABLE_KEY is a secret key, which must never be in the app.',
}

const SIGN_IN_NOTE =
  'This challenge is invite-only. Sign in with the Google account your invite was sent to.'

/** The words and buttons for every state except `member`. */
export function gateScreen(state: Exclude<GateState, { kind: 'member' }>): GateScreen {
  switch (state.kind) {
    case 'unconfigured':
      return {
        hero: 'Sign-in isn’t set up here.',
        note: `${PROBLEM_NOTES[state.problem]} Nobody can sign in until it is fixed and the site is built again.`,
        status: null,
        primary: null,
        secondary: null,
      }

    case 'checking':
      return { hero: null, note: null, status: 'Checking who you are…', primary: null, secondary: null }

    case 'joining':
      return { hero: null, note: null, status: 'Checking your invite…', primary: null, secondary: null }

    case 'signed-out':
      return {
        hero: 'One topic a day, in your own words.',
        note: SIGN_IN_NOTE,
        status: state.failed ? 'Sign-in didn’t finish. Try again.' : null,
        primary: state.redirecting
          ? { label: 'Opening Google…', intent: 'sign-in', disabled: true }
          : { label: 'Continue with Google', intent: 'sign-in' },
        secondary: null,
      }

    case 'refused':
      return refusedScreen(state.refusal, state.email)
  }
}

function refusedScreen(refusal: Exclude<Refusal, 'signed_out'>, email: string): GateScreen {
  const signOut: GateButton = { label: 'Sign out', intent: 'sign-out' }

  switch (refusal) {
    case 'not_invited':
      return {
        hero: 'You’re not on the list.',
        note: `${email} isn’t invited to this challenge. If your invite went to another Google account, sign in with that one.`,
        status: null,
        primary: { label: 'Use another account', intent: 'switch-account' },
        secondary: signOut,
      }

    case 'google_only':
      return {
        hero: 'Google accounts only.',
        note: 'This challenge only lets in a confirmed Google account. Sign in with Google to join.',
        status: null,
        primary: { label: 'Continue with Google', intent: 'switch-account' },
        secondary: signOut,
      }

    case 'unreachable':
      return {
        hero: 'Can’t reach the challenge.',
        note: 'Check your connection, then try again.',
        status: null,
        primary: { label: 'Try again', intent: 'retry' },
        secondary: signOut,
      }
  }
}

/** The parameters a failed trip to Google leaves in the address. */
const ERROR_PARAMS = ['error', 'error_code', 'error_description'] as const

/** True when the address says the last sign-in came back with an error. */
export function hasSignInError(href: string): boolean {
  const url = new URL(href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))

  return ERROR_PARAMS.some((name) => url.searchParams.has(name) || hash.has(name))
}

/** The same address with those error parameters taken out. */
export function withoutSignInError(href: string): string {
  const url = new URL(href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))

  for (const name of ERROR_PARAMS) {
    url.searchParams.delete(name)
    hash.delete(name)
  }

  const rest = hash.toString()
  url.hash = rest === '' ? '' : `#${rest}`

  return url.toString()
}

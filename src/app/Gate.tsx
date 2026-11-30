import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'

import {
  gateScreen,
  gateState,
  hasSignInError,
  withoutSignInError,
  type GateButton,
  type GateIntent,
  type GateScreen,
  type SignedInUser,
} from '@/app/gate'
import { joinChallenge, type JoinResult, type Member } from '@/data/members'
import { configProblem, getClient, type ConfigProblem } from '@/data/supabase'

function userOf(session: Session | null): SignedInUser | null {
  if (session === null) {
    return null
  }

  return { id: session.user.id, email: session.user.email ?? '' }
}

/** One gate screen. Pure markup, so it renders the same in a test. */
export function GateView({
  screen,
  onIntent,
}: {
  readonly screen: GateScreen
  readonly onIntent: (intent: GateIntent) => void
}) {
  const button = (spec: GateButton, className: string) => (
    <button
      className={className}
      type="button"
      disabled={spec.disabled === true}
      onClick={() => onIntent(spec.intent)}
    >
      {spec.label}
    </button>
  )

  return (
    <div className="shell">
      <header className="app-header">
        <p className="wordmark">Anansi&rsquo;s Web</p>
      </header>

      <main className="app-main">
        <section className="ritual gate" aria-labelledby={screen.hero === null ? undefined : 'gate-title'}>
          {screen.hero === null ? null : (
            <h1 className="hero" id="gate-title">
              {screen.hero}
            </h1>
          )}

          {screen.note === null ? null : <p className="gate__note">{screen.note}</p>}

          {screen.primary === null && screen.secondary === null ? null : (
            <div className="actions">
              {screen.primary === null ? null : button(screen.primary, 'action')}
              {screen.secondary === null ? null : button(screen.secondary, 'ghost')}
            </div>
          )}

          <p className="status gate__status" role="status" aria-live="polite">
            {screen.status ?? ''}
          </p>
        </section>
      </main>
    </div>
  )
}

/** The line under the app for a member: who is signed in, and the way out. */
export function AccountBar({
  member,
  onSignOut,
}: {
  readonly member: Member
  readonly onSignOut: () => void
}) {
  return (
    <footer className="account">
      <p className="account__who">
        Signed in as <span className="account__email">{member.email}</span>
      </p>
      <button className="account__sign-out" type="button" onClick={onSignOut}>
        Sign out
      </button>
    </footer>
  )
}

/**
 * Lets only members past (spec 0014, Phase 4): Google sign-in through
 * Supabase, then `join_challenge()`, which the database answers. `children`
 * is drawn only for a member.
 */
export function Gate({
  children,
  client = getClient(),
  problem = configProblem(),
}: {
  readonly children: (member: Member, account: ReactNode) => ReactNode
  readonly client?: SupabaseClient | null
  /** Why there is no client; only read when `client` is `null`. */
  readonly problem?: ConfigProblem | null
}) {
  const [user, setUser] = useState<SignedInUser | null | undefined>(undefined)
  // Each answer is kept with the person and attempt it belongs to, so a new
  // sign-in never shows the last person's answer, even for one frame.
  const [joined, setJoined] = useState<{
    readonly id: string
    readonly attempt: number
    readonly result: JoinResult
  } | null>(null)
  const [redirecting, setRedirecting] = useState(false)
  const [signInFailed, setSignInFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Read the saved session (or the one Google just sent back), then follow
  // sign-in and sign-out. Supabase calls are never made inside the listener.
  useEffect(() => {
    if (client === null) {
      return
    }

    let alive = true

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (alive) {
        setUser(userOf(session))
      }
    })

    void (async () => {
      const failedInUrl = hasSignInError(window.location.href)
      const { error } = await client.auth.initialize()
      const { data: current } = await client.auth.getSession()

      if (!alive) {
        return
      }

      if (failedInUrl) {
        window.history.replaceState(window.history.state, '', withoutSignInError(window.location.href))
      }

      setSignInFailed(failedInUrl || error !== null)
      setUser(userOf(current.session))
    })()

    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [client])

  // A new person signed in, or "Try again": ask the database to let them in.
  const currentId = user === undefined || user === null ? null : user.id

  useEffect(() => {
    if (client === null || currentId === null) {
      return
    }

    let alive = true

    void joinChallenge(client).then((result) => {
      if (alive) {
        setJoined({ id: currentId, attempt, result })
      }
    })

    return () => {
      alive = false
    }
  }, [client, currentId, attempt])

  const signIn = useCallback(
    async (chooseAccount: boolean): Promise<void> => {
      if (client === null) {
        return
      }

      setRedirecting(true)
      setSignInFailed(false)

      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          // Back to this same site: production or this preview.
          redirectTo: window.location.origin,
          ...(chooseAccount ? { queryParams: { prompt: 'select_account' } } : {}),
        },
      })

      // On success the browser has already left for Google.
      if (error !== null) {
        setRedirecting(false)
        setSignInFailed(true)
      }
    },
    [client],
  )

  const signOut = useCallback(async (): Promise<void> => {
    if (client === null) {
      return
    }

    // This device only: signing out on the phone keeps the laptop signed in.
    await client.auth.signOut({ scope: 'local' })
    setRedirecting(false)
    setUser(null)
  }, [client])

  const onIntent = useCallback(
    (intent: GateIntent): void => {
      switch (intent) {
        case 'sign-in':
          void signIn(false)
          return
        case 'switch-account':
          void (async () => {
            if (client !== null) {
              await client.auth.signOut({ scope: 'local' })
            }
            await signIn(true)
          })()
          return
        case 'retry':
          setAttempt((count) => count + 1)
          return
        case 'sign-out':
          void signOut()
          return
      }
    },
    [client, signIn, signOut],
  )

  const join =
    joined !== null && joined.id === currentId && joined.attempt === attempt
      ? joined.result
      : 'pending'

  const state = gateState({
    configProblem: client === null ? (problem ?? 'url-missing') : null,
    user,
    join,
    redirecting,
    signInFailed,
  })

  if (state.kind === 'member') {
    return <>{children(state.member, <AccountBar member={state.member} onSignOut={() => void signOut()} />)}</>
  }

  return <GateView screen={gateScreen(state)} onIntent={onIntent} />
}

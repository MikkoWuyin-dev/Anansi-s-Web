import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import type { SupabaseClient } from '@supabase/supabase-js'

import { cardView, firstName, greeting, historyDays } from '@/app/card'
import { CardScreen } from '@/app/CardScreen'
import { HistoryList, type HistoryLoad } from '@/app/HistoryList'
import {
  applyMode,
  loadChoice,
  resolveMode,
  saveChoice,
  subscribeToSystemMode,
  systemMode,
  toggleChoice,
} from '@/app/mode'
import { ModeSwitch } from '@/app/ModeSwitch'
import { Sheet } from '@/app/Sheet'
import { useDailyCards } from '@/app/useDailyCards'
import { cardsBefore, lagosToday } from '@/data/cards'
import type { Member } from '@/data/members'
import { getClient } from '@/data/supabase'
import type { ModeChoice } from '@/state'

/** The person asked for less motion: the mode crossfade is skipped. */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * The member's app (spec 0014, Phase 6): the header, today's cards, and
 * History in the sheet. Drawn only behind the gate, so `client` is a member's.
 */
export function App({
  client = getClient(),
  account = null,
  member = null,
}: {
  readonly client?: SupabaseClient | null
  /** The signed-in member, for the greeting by first name (AC-63). */
  readonly member?: Member | null
  /** Who is signed in and the sign-out button, drawn under the cards (Phase 4). */
  readonly account?: ReactNode
} = {}) {
  const daily = useDailyCards(client)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [history, setHistory] = useState<HistoryLoad>({ kind: 'loading' })
  const historyHeading = useRef<HTMLHeadingElement>(null)
  const historyControl = useRef<HTMLButtonElement>(null)
  const historyRequest = useRef(0)

  // The mode has one authority: the document attribute (spec 0007). The
  // choice is the person's; with none, the system preference decides and is
  // followed while the page stays open.
  const [choice, setChoice] = useState<ModeChoice>(loadChoice)
  const system = useSyncExternalStore(subscribeToSystemMode, systemMode, () => 'dark' as const)
  const mode = resolveMode(choice, system)

  useLayoutEffect(() => {
    applyMode(mode)
  }, [mode])

  const switchMode = useCallback((): void => {
    const next = toggleChoice(choice, system)
    const commit = (): void => {
      applyMode(next)
      setChoice(next)
      saveChoice(next)
    }

    const transition = (
      document as Document & { startViewTransition?: (run: () => void) => void }
    ).startViewTransition

    if (prefersReducedMotion() || typeof transition !== 'function') {
      commit()
      return
    }

    transition.call(document, () => {
      flushSync(commit)
    })
  }, [choice, system])

  // History is read each time it opens, from the member's own rows before
  // today's Lagos date (AC-30). The date is asked of the database too.
  const loadHistory = useCallback(async (): Promise<void> => {
    const request = ++historyRequest.current
    setHistory({ kind: 'loading' })

    if (client === null) {
      setHistory({ kind: 'failed' })
      return
    }

    const today = await lagosToday(client)
    const past = today.ok ? await cardsBefore(client, today.value) : null

    if (request !== historyRequest.current) {
      return
    }

    setHistory(past !== null && past.ok ? { kind: 'ready', days: historyDays(past.value) } : { kind: 'failed' })
  }, [client])

  useEffect(() => {
    if (historyOpen) {
      void loadHistory()
    }
  }, [historyOpen, loadHistory])

  const closeHistory = useCallback((): void => {
    setHistoryOpen(false)
  }, [])

  return (
    <div className="shell">
      <header className="app-header">
        <p className="wordmark">Anansi&rsquo;s Web</p>

        <div className="controls">
          <ModeSwitch mode={mode} onToggle={switchMode} />

          <button
            className="history-open"
            type="button"
            ref={historyControl}
            aria-haspopup="dialog"
            aria-expanded={historyOpen}
            aria-controls="history-sheet"
            onClick={() => setHistoryOpen(true)}
          >
            History
          </button>
        </div>
      </header>

      <main className="app-main">
        <CardScreen
          view={cardView(daily.state)}
          greeting={
            member !== null && daily.state.load.kind === 'ready'
              ? greeting(firstName(member.display_name, member.email), daily.state.load.date)
              : null
          }
          dealtId={daily.dealtId}
          onDeal={daily.deal}
          onPick={daily.pick}
          onSaveLink={daily.saveLink}
          onRetry={daily.retry}
        />
      </main>

      <Sheet
        id="history-sheet"
        open={historyOpen}
        title="Your days"
        headingRef={historyHeading}
        returnFocusRef={historyControl}
        onClose={closeHistory}
      >
        <HistoryList load={history} onRetry={() => void loadHistory()} />
      </Sheet>

      {account}
    </div>
  )
}

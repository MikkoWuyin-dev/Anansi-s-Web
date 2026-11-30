import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

import { INITIAL_CARD_STATE, type CardState } from '@/app/card'
import { cardsOn, dealCard, lagosToday, pickCard, type Card, type CardRefusal } from '@/data/cards'

export interface DailyCards {
  readonly state: CardState
  /** The id of the card dealt by this tab's last tap, for focus. */
  readonly dealtId: number | null
  readonly deal: () => void
  readonly pick: (id: number) => void
  readonly retry: () => void
}

/**
 * Today's cards for the signed-in member (spec 0014, AC-24 to AC-29).
 *
 * Opening, refreshing, returning to the tab and recovering from a refusal all
 * *read* today's rows; only `deal` asks the database for a new card. After
 * every action the rows are read again, so the screen shows what the database
 * holds rather than what this tab assumed.
 */
export function useDailyCards(client: SupabaseClient | null): DailyCards {
  const [state, setState] = useState<CardState>(INITIAL_CARD_STATE)
  const [dealtId, setDealtId] = useState<number | null>(null)
  const busy = useRef(false)
  const date = useRef<string | null>(null)
  const alive = useRef(true)

  /** Reads the Lagos date and that date's cards. Never deals. */
  const read = useCallback(
    async (notice: CardRefusal | null, background = false): Promise<readonly Card[] | null> => {
      if (client === null) {
        setState({ load: { kind: 'failed' }, busy: null, notice: null })
        return null
      }

      const today = await lagosToday(client)
      const cards = today.ok ? await cardsOn(client, today.value) : null

      // A background read (the page came back into view) that finishes while
      // a tap's action is out leaves the screen to that action's own read.
      if (!alive.current || (background && busy.current)) {
        return null
      }

      if (!today.ok || cards === null || !cards.ok) {
        setState({ load: { kind: 'failed' }, busy: null, notice: null })
        return null
      }

      date.current = today.value
      setState({ load: { kind: 'ready', date: today.value, cards: cards.value }, busy: null, notice })
      return cards.value
    },
    [client],
  )

  useEffect(() => {
    alive.current = true
    void read(null)

    return () => {
      alive.current = false
    }
  }, [read])

  // A new Lagos day while the page stays open (AC-29): the database is asked
  // for the date again whenever the page comes back into view.
  useEffect(() => {
    if (client === null) {
      return
    }

    const check = (): void => {
      if (busy.current || document.visibilityState === 'hidden') {
        return
      }

      void lagosToday(client).then((today) => {
        if (alive.current && today.ok && today.value !== date.current && !busy.current) {
          setDealtId(null)
          void read(null, true)
        }
      })
    }

    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)

    return () => {
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [client, read])

  const act = useCallback(
    (
      kind: 'deal' | 'pick',
      id: number | null,
      run: (client: SupabaseClient) => Promise<{ ok: boolean; value?: unknown; refusal?: CardRefusal }>,
    ): void => {
      if (client === null || busy.current) {
        return
      }

      busy.current = true
      setState((current) => ({
        ...current,
        busy: kind === 'deal' ? { kind: 'deal' } : { kind: 'pick', id: id ?? 0 },
        notice: null,
      }))

      void (async () => {
        const outcome = await run(client)
        const refusal = outcome.ok ? null : (outcome.refusal ?? 'unreachable')

        const cards = await read(refusal)
        busy.current = false

        if (kind === 'deal' && outcome.ok && cards !== null && typeof outcome.value === 'number') {
          // Focus goes to the card this tap dealt: the id deal_card returned.
          setDealtId(outcome.value)
        }
      })()
    },
    [client, read],
  )

  const deal = useCallback(() => act('deal', null, (c) => dealCard(c)), [act])
  const pick = useCallback((id: number) => act('pick', id, (c) => pickCard(c, id)), [act])
  const retry = useCallback(() => {
    if (busy.current) {
      return
    }

    setState(INITIAL_CARD_STATE)
    void read(null)
  }, [read])

  return { state, dealtId, deal, pick, retry }
}

import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

import { INITIAL_CARD_STATE, previousDate, type CardState, type DayCards } from '@/app/card'
import {
  cardsOn,
  dealCard,
  lagosToday,
  pickCard,
  setLink,
  yesterdayOpen,
  type Card,
  type CardRefusal,
} from '@/data/cards'

export interface DailyCards {
  readonly state: CardState
  /** The id of the card dealt by this tab's last tap, for focus. */
  readonly dealtId: number | null
  readonly deal: () => void
  readonly pick: (id: number) => void
  /** Saves a link; resolves `true` when the database accepted it. */
  readonly saveLink: (id: number, link: string) => Promise<boolean>
  readonly retry: () => void
}

type Outcome = { readonly ok: boolean; readonly value?: unknown; readonly refusal?: CardRefusal }

/**
 * The signed-in member's cards (spec 0014, AC-24 to AC-29, AC-34 to AC-39).
 *
 * Opening, refreshing, returning to the tab and recovering from a refusal all
 * *read*: today's Lagos date, whether yesterday is still open, and those
 * dates' rows. Only `deal` asks the database for a new card. After every
 * action the rows are read again, so the screen shows what the database holds
 * rather than what this tab assumed.
 */
export function useDailyCards(client: SupabaseClient | null): DailyCards {
  const [state, setState] = useState<CardState>(INITIAL_CARD_STATE)
  const [dealtId, setDealtId] = useState<number | null>(null)
  const busy = useRef(false)
  const date = useRef<string | null>(null)
  const alive = useRef(true)

  /** Reads the dates and their cards. Never deals. */
  const read = useCallback(
    async (notice: CardRefusal | null, background = false): Promise<readonly Card[] | null> => {
      if (client === null) {
        setState({ load: { kind: 'failed' }, busy: null, notice: null })
        return null
      }

      const today = await lagosToday(client)
      const [cards, open] = today.ok
        ? await Promise.all([cardsOn(client, today.value), yesterdayOpen(client)])
        : [null, null]
      const earlier =
        today.ok && open !== null && open.ok && open.value
          ? await cardsOn(client, previousDate(today.value))
          : null

      // A background read (the page came back into view) that finishes while
      // a tap's action is out leaves the screen to that action's own read.
      if (!alive.current || (background && busy.current)) {
        return null
      }

      if (!today.ok || cards === null || !cards.ok || open === null || !open.ok || (earlier !== null && !earlier.ok)) {
        setState({ load: { kind: 'failed' }, busy: null, notice: null })
        return null
      }

      const yesterday: DayCards | null =
        earlier === null || !earlier.ok ? null : { date: previousDate(today.value), cards: earlier.value }

      if (date.current !== null && date.current !== today.value) {
        setDealtId(null)
      }

      date.current = today.value
      setState({
        load: { kind: 'ready', date: today.value, cards: cards.value, yesterday },
        busy: null,
        notice,
      })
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

  // Whenever the page comes back into view (AC-29, AC-38) the rows are read
  // again: a new Lagos day, yesterday closing at 06:00, and another device's
  // changes all show without a reload. Reading never deals.
  useEffect(() => {
    if (client === null) {
      return
    }

    const check = (): void => {
      if (!busy.current && document.visibilityState !== 'hidden') {
        void read(null, true)
      }
    }

    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)

    return () => {
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [client, read])

  const act = useCallback(
    async (
      kind: 'deal' | 'pick' | 'link',
      id: number | null,
      run: (client: SupabaseClient) => Promise<Outcome>,
    ): Promise<boolean> => {
      if (client === null || busy.current) {
        return false
      }

      busy.current = true
      setState((current) => ({
        ...current,
        busy: kind === 'deal' ? { kind: 'deal' } : { kind, id: id ?? 0 },
        notice: null,
      }))

      const outcome = await run(client)
      const refusal = outcome.ok ? null : (outcome.refusal ?? 'unreachable')

      const cards = await read(refusal)
      busy.current = false

      if (kind === 'deal' && outcome.ok && cards !== null && typeof outcome.value === 'number') {
        // Focus goes to the card this tap dealt: the id deal_card returned.
        setDealtId(outcome.value)
      }

      return outcome.ok
    },
    [client, read],
  )

  const deal = useCallback(() => void act('deal', null, (c) => dealCard(c)), [act])
  const pick = useCallback((id: number) => void act('pick', id, (c) => pickCard(c, id)), [act])
  const saveLink = useCallback(
    (id: number, link: string) => act('link', id, (c) => setLink(c, id, link)),
    [act],
  )
  const retry = useCallback(() => {
    if (busy.current) {
      return
    }

    setState(INITIAL_CARD_STATE)
    void read(null)
  }, [read])

  return { state, dealtId, deal, pick, saveLink, retry }
}

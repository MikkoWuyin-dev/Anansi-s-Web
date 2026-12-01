import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

import { INITIAL_CARD_STATE, type CardState, type DayCards } from '@/app/card'
import {
  cardsOn,
  dealCard,
  lagosToday,
  myStreaks,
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
 * The signed-in member's cards (spec 0014, AC-24 to AC-29, AC-34 to AC-39, AC-46).
 *
 * Opening, refreshing, returning to the tab and recovering from a refusal all
 * *read*: today's Lagos date, whether yesterday is still open, those dates'
 * rows, and the streaks (AC-46). Only `deal` asks the database for a new
 * card. After every action the rows are read again, so the screen shows what
 * the database holds rather than what this tab assumed.
 */
export function useDailyCards(client: SupabaseClient | null): DailyCards {
  const [state, setState] = useState<CardState>(INITIAL_CARD_STATE)
  const [dealtId, setDealtId] = useState<number | null>(null)
  const busy = useRef(false)
  const date = useRef<string | null>(null)
  const alive = useRef(true)
  // Every read takes a number; only the newest may draw. An older read that
  // lands late (a slow focus read overtaken by a save) is dropped.
  const seq = useRef(0)
  const backgroundReading = useRef(false)

  /** Reads the dates and their cards. Never deals. */
  const read = useCallback(
    async (notice: CardRefusal | null, background = false): Promise<readonly Card[] | null> => {
      if (client === null) {
        setState({ load: { kind: 'failed' }, busy: null, notice: null })
        return null
      }

      const n = ++seq.current
      // The streaks need no date from here (the database has its own), so
      // they are asked for alongside, adding no wait. Across midnight the two
      // answers can belong to different Lagos days for one read; the next
      // read (any return to the page, any action) puts them back together.
      const streaksRead = myStreaks(client)
      const today = await lagosToday(client)
      const [cards, open] = today.ok
        ? await Promise.all([cardsOn(client, today.value), yesterdayOpen(client)])
        : [null, null]
      // The open date comes from the database; it must be before today (a
      // pair of answers either side of midnight could otherwise disagree).
      const openDate = today.ok && open !== null && open.ok && open.value !== null && open.value < today.value
        ? open.value
        : null
      const earlier = openDate === null ? null : await cardsOn(client, openDate)
      const streaks = await streaksRead

      // A newer read has started (a tap's action, or another return to the
      // page), or a background read finished while an action is out: the
      // newer read draws the screen.
      if (!alive.current || n !== seq.current || (background && busy.current)) {
        return null
      }

      const failed = !today.ok || cards === null || !cards.ok || open === null || !open.ok || (earlier !== null && !earlier.ok)

      if (failed) {
        // A blip while the page comes back into view keeps what is on screen
        // (and anything being typed); only a read the member asked for fails.
        if (!background) {
          setState((current) => ({ load: { kind: 'failed' }, busy: null, notice: null, kept: current.kept ?? null }))
        }
        return null
      }

      const yesterday: DayCards | null =
        openDate === null || earlier === null || !earlier.ok ? null : { date: openDate, cards: earlier.value }

      if (date.current !== null && date.current !== today.value) {
        setDealtId(null)
      }

      date.current = today.value
      setState((current) => ({
        // A failed streak read only hides the line; the cards still work (AC-46).
        load: { kind: 'ready', date: today.value, cards: cards.value, yesterday, streaks: streaks.ok ? streaks.value : null },
        busy: null,
        notice,
        kept: current.kept ?? null,
      }))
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
  // again: a new Lagos day, yesterday closing at noon, and another device's
  // changes all show without a reload. Reading never deals.
  useEffect(() => {
    if (client === null) {
      return
    }

    // One return to the page fires both focus and visibilitychange: one read.
    const check = (): void => {
      if (!busy.current && !backgroundReading.current && document.visibilityState !== 'hidden') {
        backgroundReading.current = true
        void read(null, true).finally(() => {
          backgroundReading.current = false
        })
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

      if (kind === 'link' && outcome.ok) {
        // The saved card's date is kept for the rest of this visit (AC-68), so
        // once it is yesterday's (now, or after midnight when today's card was
        // saved at 00:05) it stays on screen, done, instead of vanishing. Set
        // before the read so it never blinks; it only ever matches yesterday.
        setState((current) => {
          if (current.load.kind !== 'ready') {
            return current
          }

          const saved = [...current.load.cards, ...(current.load.yesterday?.cards ?? [])].find((card) => card.id === id)
          return saved === undefined ? current : { ...current, kept: saved.date }
        })
      }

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

    // A kept yesterday survives "Try again"; only a reload forgets it (AC-68).
    setState((current) => ({ ...INITIAL_CARD_STATE, kept: current.kept ?? null }))
    void read(null)
  }, [read])

  return { state, dealtId, deal, pick, saveLink, retry }
}

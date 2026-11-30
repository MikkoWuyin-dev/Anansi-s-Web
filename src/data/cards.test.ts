import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'

import {
  CARD_REFUSALS,
  cardOf,
  cardRefusalOf,
  cardsBefore,
  cardsOn,
  dealCard,
  lagosToday,
  myStreaks,
  pastCardOf,
  pickCard,
  setLink,
  yesterdayOpen,
} from '@/data/cards'

type Answer = { data: unknown; error: { message: string } | null }

const ROW = {
  id: 7,
  card_date: '2026-12-09',
  reveal_order: 1,
  status: 'offered',
  video_link: null,
  topics: { title: 'Why bread rises', angle: 'Yeast breathes.' },
}

/**
 * A stand-in for the client that records every call: the RPC name and its
 * arguments, and each step of a table query.
 */
function fake(answer: (call: string) => Answer | Promise<Answer>) {
  const calls: string[] = []

  const query = (table: string) => {
    const steps: string[] = [`from:${table}`]
    const builder = {
      select: (columns: string) => (steps.push(`select:${columns}`), builder),
      eq: (column: string, value: unknown) => (steps.push(`eq:${column}=${String(value)}`), builder),
      lt: (column: string, value: unknown) => (steps.push(`lt:${column}=${String(value)}`), builder),
      order: (column: string, options: { ascending: boolean }) => (
        steps.push(`order:${column}:${options.ascending ? 'asc' : 'desc'}`), builder
      ),
      then: (resolve: (value: Answer) => unknown, reject: (reason: unknown) => unknown) => {
        calls.push(steps.join(' '))
        return Promise.resolve(answer(steps.join(' '))).then(resolve, reject)
      },
    }
    return builder
  }

  const client = {
    rpc: (name: string, args?: unknown) => {
      const call = args === undefined ? `rpc:${name}` : `rpc:${name} ${JSON.stringify(args)}`
      calls.push(call)
      return Promise.resolve(answer(call))
    },
    from: query,
  } as unknown as SupabaseClient

  return { client, calls }
}

describe('reading a refusal', () => {
  it('knows every reason the card functions raise', () => {
    for (const reason of CARD_REFUSALS) {
      expect(cardRefusalOf(`anansi:${reason}`)).toBe(reason)
    }
  })

  it('names an unknown database reason a refusal, not a network failure', () => {
    expect(cardRefusalOf('anansi:card_fixed')).toBe('refused')
  })

  it('treats anything else as out of reach', () => {
    expect(cardRefusalOf('Failed to fetch')).toBe('unreachable')
    expect(cardRefusalOf(null)).toBe('unreachable')
  })
})

describe('reading rows', () => {
  it('reads a card with its topic', () => {
    expect(cardOf(ROW)).toEqual({
      id: 7,
      date: '2026-12-09',
      order: 1,
      picked: false,
      link: null,
      title: 'Why bread rises',
      angle: 'Yeast breathes.',
    })
  })

  it('accepts the topic as a one-item list too', () => {
    expect(cardOf({ ...ROW, topics: [ROW.topics] })?.title).toBe('Why bread rises')
  })

  it('refuses a row it cannot draw honestly', () => {
    expect(cardOf({ ...ROW, topics: null })).toBeNull()
    expect(cardOf({ ...ROW, status: 'done' })).toBeNull()
    expect(cardOf({ ...ROW, card_date: '9 Dec' })).toBeNull()
    expect(cardOf({ ...ROW, topics: { title: 'x' } })).toBeNull()
    expect(cardOf('row')).toBeNull()
  })

  it('reads a past card without needing its angle', () => {
    expect(pastCardOf({ ...ROW, status: 'picked', video_link: 'https://x.test/v', topics: { title: 't' } })).toEqual({
      date: '2026-12-09',
      order: 1,
      picked: true,
      link: 'https://x.test/v',
      title: 't',
    })
  })
})

describe('the database calls', () => {
  it('asks Postgres for the Lagos date', async () => {
    const { client, calls } = fake(() => ({ data: '2026-12-09', error: null }))

    expect(await lagosToday(client)).toEqual({ ok: true, value: '2026-12-09' })
    expect(calls).toEqual(['rpc:lagos_today'])
  })

  it('refuses a date that is not a date', async () => {
    const { client } = fake(() => ({ data: 'tomorrow', error: null }))

    expect(await lagosToday(client)).toEqual({ ok: false, refusal: 'unreachable' })
  })

  it("reads one date's cards in dealt order, and never deals", async () => {
    const { client, calls } = fake(() => ({ data: [ROW, { bad: true }], error: null }))
    const result = await cardsOn(client, '2026-12-09')

    expect(result.ok && result.value.map((card) => card.id)).toEqual([7])
    expect(calls).toEqual([
      'from:daily_cards select:id, card_date, reveal_order, status, video_link, topics(title, angle) eq:card_date=2026-12-09 order:reveal_order:asc',
    ])
    expect(calls.some((call) => call.includes('deal_card'))).toBe(false)
  })

  it('reads History before a date, newest first, without angles', async () => {
    const { client, calls } = fake(() => ({ data: [], error: null }))

    expect(await cardsBefore(client, '2026-12-09')).toEqual({ ok: true, value: [] })
    expect(calls[0]).toContain('select:id, card_date, reveal_order, status, video_link, topics(title) ')
    expect(calls[0]).toContain('lt:card_date=2026-12-09 order:card_date:desc order:reveal_order:asc')
  })

  it('deals through the database function and reports its refusal', async () => {
    const { client, calls } = fake(() => ({ data: null, error: { message: 'anansi:no_cards_left' } }))

    expect(await dealCard(client)).toEqual({ ok: false, refusal: 'no_cards_left' })
    expect(calls).toEqual(['rpc:deal_card'])
  })

  it('gives the id of the card it dealt', async () => {
    const { client } = fake(() => ({ data: { ...ROW, id: 42 }, error: null }))

    expect(await dealCard(client)).toEqual({ ok: true, value: 42 })
  })

  it('picks by card id', async () => {
    const { client, calls } = fake(() => ({ data: { ...ROW, status: 'picked' }, error: null }))

    expect(await pickCard(client, 7)).toEqual({ ok: true, value: true })
    expect(calls).toEqual(['rpc:pick_card {"card_id":7}'])
  })

  it('turns a thrown network failure into "unreachable"', async () => {
    const { client } = fake(() => Promise.reject(new Error('offline')))

    expect(await pickCard(client, 7)).toEqual({ ok: false, refusal: 'unreachable' })
    expect(await cardsOn(client, '2026-12-09')).toEqual({ ok: false, refusal: 'unreachable' })
  })

  it('saves a link by card id, and reports the link refusals by name', async () => {
    const ok = fake(() => ({ data: { ...ROW, status: 'picked', video_link: 'https://x.test' }, error: null }))

    expect(await setLink(ok.client, 7, 'https://x.test')).toEqual({ ok: true, value: true })
    expect(ok.calls).toEqual(['rpc:set_link {"card_id":7,"link":"https://x.test"}'])

    for (const reason of ['link_blank', 'link_too_long', 'link_not_web', 'not_picked', 'window_closed', 'link_permanent']) {
      const refused = fake(() => ({ data: null, error: { message: `anansi:${reason}` } }))

      expect(await setLink(refused.client, 7, 'x')).toEqual({ ok: false, refusal: reason })
    }
  })

  it("asks Postgres for yesterday's date while it is open, and takes null as closed", async () => {
    const open = fake(() => ({ data: '2026-12-08', error: null }))
    const closed = fake(() => ({ data: null, error: null }))
    const odd = fake(() => ({ data: true, error: null }))

    expect(await yesterdayOpen(open.client)).toEqual({ ok: true, value: '2026-12-08' })
    expect(open.calls).toEqual(['rpc:yesterday_open'])
    expect(await yesterdayOpen(closed.client)).toEqual({ ok: true, value: null })
    expect(await yesterdayOpen(odd.client)).toEqual({ ok: false, refusal: 'unreachable' })
  })

  it('reads the streaks from my_streaks() and draws nothing it cannot trust', async () => {
    const good = fake(() => ({ data: { current_streak: 2, longest_streak: 5 }, error: null }))
    const asSet = fake(() => ({ data: [{ current_streak: 0, longest_streak: 0 }], error: null }))

    expect(await myStreaks(good.client)).toEqual({ ok: true, value: { current: 2, longest: 5 } })
    expect(good.calls).toEqual(['rpc:my_streaks'])
    expect(await myStreaks(asSet.client)).toEqual({ ok: true, value: { current: 0, longest: 0 } })

    for (const data of [
      null,
      [],
      { current_streak: 3, longest_streak: 2 },
      { current_streak: -1, longest_streak: 2 },
      { current_streak: 1.5, longest_streak: 2 },
      { current_streak: '1', longest_streak: 2 },
    ]) {
      expect(await myStreaks(fake(() => ({ data, error: null })).client)).toEqual({ ok: false, refusal: 'unreachable' })
    }

    const refused = fake(() => ({ data: null, error: { message: 'anansi:not_a_member' } }))
    expect(await myStreaks(refused.client)).toEqual({ ok: false, refusal: 'not_a_member' })
  })
})

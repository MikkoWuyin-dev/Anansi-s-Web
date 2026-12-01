// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Card, Result, Streaks } from '@/data/cards'

// The hook's only door to the database is `@/data/cards`; each test sets
// what the database answers and counts what the hook asked (spec 0014, AC-61).
const db = vi.hoisted(() => ({
  lagosToday: vi.fn(),
  cardsOn: vi.fn(),
  yesterdayOpen: vi.fn(),
  myStreaks: vi.fn(),
  dealCard: vi.fn(),
  pickCard: vi.fn(),
  setLink: vi.fn(),
}))

vi.mock('@/data/cards', () => db)

import { useDailyCards } from './useDailyCards'

const client = {} as SupabaseClient
const ok = <T,>(value: T): Result<T> => ({ ok: true, value })

const card = (id: number, title: string): Card => ({
  id,
  date: '2026-12-10',
  order: id,
  picked: false,
  link: null,
  title,
  angle: 'angle',
})

/** A promise the test resolves by hand, to make one answer land late. */
function later<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

const titles = (state: ReturnType<typeof useDailyCards>['state']): string[] =>
  state.load.kind === 'ready' ? state.load.cards.map((c) => c.title) : []

const returnToPage = (): void => {
  window.dispatchEvent(new Event('focus'))
}

beforeEach(() => {
  db.lagosToday.mockResolvedValue(ok('2026-12-10'))
  db.cardsOn.mockResolvedValue(ok([card(1, 'First')]))
  db.yesterdayOpen.mockResolvedValue(ok(null))
  db.myStreaks.mockResolvedValue(ok<Streaks>({ current: 0, longest: 0 }))
  db.dealCard.mockResolvedValue(ok(2))
  db.pickCard.mockResolvedValue(ok(true))
  db.setLink.mockResolvedValue(ok(true))
})

afterEach(() => {
  // No globals in this suite, so Testing Library can't unmount by itself;
  // a hook left mounted would answer the next test's focus events.
  cleanup()
  vi.clearAllMocks()
})

describe('useDailyCards', () => {
  it('opening, returning to the page and "Try again" only read; they never deal', async () => {
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    await act(async () => {
      returnToPage()
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await waitFor(() => expect(db.lagosToday.mock.calls.length).toBeGreaterThanOrEqual(2))

    await act(async () => {
      result.current.retry()
    })
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    expect(db.dealCard).not.toHaveBeenCalled()
  })

  it('a deal tap deals once, then reads again', async () => {
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))
    db.cardsOn.mockResolvedValue(ok([card(1, 'First'), card(2, 'Second')]))

    await act(async () => {
      result.current.deal()
    })

    await waitFor(() => expect(titles(result.current.state)).toEqual(['First', 'Second']))
    expect(db.dealCard).toHaveBeenCalledTimes(1)
    expect(result.current.dealtId).toBe(2)
  })

  it('a late read never draws over a newer one', async () => {
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    // A return to the page starts a read whose rows arrive late, holding the
    // old screen; a deal starts after it and its read lands first.
    const slow = later<Result<Card[]>>()
    db.cardsOn.mockReturnValueOnce(slow.promise)
    await act(async () => {
      returnToPage()
    })

    db.cardsOn.mockResolvedValue(ok([card(1, 'First'), card(2, 'Second')]))
    await act(async () => {
      result.current.deal()
    })
    await waitFor(() => expect(titles(result.current.state)).toEqual(['First', 'Second']))

    await act(async () => {
      slow.resolve(ok([card(1, 'Stale')]))
    })

    expect(titles(result.current.state)).toEqual(['First', 'Second'])
  })

  it('a failed read on returning to the page keeps the screen', async () => {
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(titles(result.current.state)).toEqual(['First']))

    db.lagosToday.mockResolvedValueOnce({ ok: false, refusal: 'unreachable' })
    await act(async () => {
      returnToPage()
    })
    await waitFor(() => expect(db.lagosToday).toHaveBeenCalledTimes(2))

    expect(result.current.state.load.kind).toBe('ready')
    expect(titles(result.current.state)).toEqual(['First'])
  })

  it("saving yesterday's link keeps yesterday on screen (AC-68)", async () => {
    const past = { ...card(9, 'Yesterday'), date: '2026-12-09', picked: true }
    db.yesterdayOpen.mockResolvedValue(ok('2026-12-09'))
    db.cardsOn.mockImplementation((_c: unknown, date: string) =>
      Promise.resolve(ok(date === '2026-12-09' ? [past] : [card(1, 'First')])),
    )
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    await act(async () => {
      await result.current.saveLink(1, 'https://x.test/today')
    })
    // Today's card is kept by its own date, which only matters after midnight.
    expect(result.current.state.kept).toBe('2026-12-10')

    db.cardsOn.mockImplementation((_c: unknown, date: string) =>
      Promise.resolve(ok(date === '2026-12-09' ? [{ ...past, link: 'https://x.test/y' }] : [card(1, 'First')])),
    )
    await act(async () => {
      await result.current.saveLink(9, 'https://x.test/y')
    })

    expect(result.current.state.kept).toBe('2026-12-09')
    await act(async () => {
      returnToPage()
    })
    await waitFor(() => expect(db.lagosToday).toHaveBeenCalledTimes(4))
    expect(result.current.state.kept).toBe('2026-12-09')
  })

  it("today's card saved just after midnight stays on screen as yesterday (AC-68)", async () => {
    const mine = { ...card(1, 'First'), picked: true }
    db.cardsOn.mockResolvedValue(ok([mine]))
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    // The save lands at 00:05: the read after it finds a new Lagos day, and
    // the card just saved is now yesterday's, done.
    db.lagosToday.mockResolvedValue(ok('2026-12-11'))
    db.yesterdayOpen.mockResolvedValue(ok('2026-12-10'))
    db.cardsOn.mockImplementation((_c: unknown, date: string) =>
      Promise.resolve(ok(date === '2026-12-10' ? [{ ...mine, link: 'https://x.test/late' }] : [])),
    )
    await act(async () => {
      await result.current.saveLink(1, 'https://x.test/late')
    })

    const { state } = result.current
    expect(state.load.kind === 'ready' && state.load.yesterday?.date).toBe('2026-12-10')
    expect(state.kept).toBe('2026-12-10')
  })

  it('a kept yesterday survives a failed read and "Try again"', async () => {
    const past = { ...card(9, 'Yesterday'), date: '2026-12-09', picked: true }
    db.yesterdayOpen.mockResolvedValue(ok('2026-12-09'))
    db.cardsOn.mockImplementation((_c: unknown, date: string) => Promise.resolve(ok(date === '2026-12-09' ? [past] : [])))
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    db.lagosToday.mockResolvedValueOnce({ ok: false, refusal: 'unreachable' })
    await act(async () => {
      await result.current.saveLink(9, 'https://x.test/y')
    })
    expect(result.current.state.load.kind).toBe('failed')
    expect(result.current.state.kept).toBe('2026-12-09')

    await act(async () => {
      result.current.retry()
    })
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))
    expect(result.current.state.kept).toBe('2026-12-09')
  })

  it("a refused save on yesterday's card keeps nothing", async () => {
    db.yesterdayOpen.mockResolvedValue(ok('2026-12-09'))
    db.cardsOn.mockImplementation((_c: unknown, date: string) =>
      Promise.resolve(ok(date === '2026-12-09' ? [{ ...card(9, 'Yesterday'), date, picked: true }] : [])),
    )
    db.setLink.mockResolvedValue({ ok: false, refusal: 'window_closed' })
    const { result } = renderHook(() => useDailyCards(client))
    await waitFor(() => expect(result.current.state.load.kind).toBe('ready'))

    await act(async () => {
      await result.current.saveLink(9, 'https://x.test/late')
    })

    expect(result.current.state.kept ?? null).toBeNull()
  })

  it('a failed read the member asked for shows the failure', async () => {
    db.lagosToday.mockResolvedValue({ ok: false, refusal: 'unreachable' })
    const { result } = renderHook(() => useDailyCards(client))

    await waitFor(() => expect(result.current.state.load.kind).toBe('failed'))
    expect(db.dealCard).not.toHaveBeenCalled()
  })
})

import { describe, expect, it } from 'vitest'

import {
  cardView,
  COPY,
  dateLabel,
  historyDays,
  INITIAL_CARD_STATE,
  REFUSAL_COPY,
  type CardState,
} from '@/app/card'
import { CARD_REFUSALS, type Card } from '@/data/cards'

const card = (id: number, order: number, extra: Partial<Card> = {}): Card => ({
  id,
  date: '2026-12-09',
  order,
  picked: false,
  link: null,
  title: `Topic ${id}`,
  angle: `Angle ${id}`,
  ...extra,
})

const ready = (cards: Card[], extra: Partial<CardState> = {}): CardState => ({
  load: { kind: 'ready', date: '2026-12-09', cards },
  busy: null,
  notice: null,
  ...extra,
})

describe('the card screen', () => {
  it('waits while today is read, and offers a retry when it cannot be', () => {
    expect(cardView(INITIAL_CARD_STATE)).toEqual({ kind: 'loading' })
    expect(cardView({ ...INITIAL_CARD_STATE, load: { kind: 'failed' } })).toEqual({
      kind: 'failed',
      message: COPY.loadFailed,
    })
  })

  it('with no cards yet, offers the one deal button (AC-24)', () => {
    expect(cardView(ready([]))).toEqual({ kind: 'empty', dealLabel: COPY.deal, disabled: false, notice: null })
  })

  it('disables the deal button while a deal is out', () => {
    const view = cardView(ready([], { busy: { kind: 'deal' } }))

    expect(view).toMatchObject({ kind: 'empty', dealLabel: COPY.dealing, disabled: true })
  })

  it('shows every revealed card in dealt order, with re-rolls left (AC-25)', () => {
    const view = cardView(ready([card(9, 2), card(4, 1)]))

    expect(view.kind).toBe('cards')
    if (view.kind !== 'cards') return
    expect(view.cards.map((item) => item.card.id)).toEqual([4, 9])
    expect(view.reroll).toEqual({ label: COPY.reroll, left: 1, disabled: false })
    expect(view.allDealt).toBe(false)
  })

  it('removes the re-roll at three cards and says so', () => {
    const view = cardView(ready([card(1, 1), card(2, 2), card(3, 3)]))

    expect(view).toMatchObject({ kind: 'cards', reroll: null, allDealt: true })
  })

  it('marks the pick and offers a switch on the others (AC-27)', () => {
    const view = cardView(ready([card(1, 1), card(2, 2, { picked: true })]))

    if (view.kind !== 'cards') throw new Error('expected cards')
    expect(view.cards.map((item) => item.pickLabel)).toEqual([COPY.switchTo, COPY.picked])
  })

  it('offers a plain pick before anything is picked', () => {
    const view = cardView(ready([card(1, 1)]))

    if (view.kind !== 'cards') throw new Error('expected cards')
    expect(view.cards[0]?.pickLabel).toBe(COPY.pick)
  })

  it('locks picks and the re-roll once a link is saved (rule 10)', () => {
    const view = cardView(ready([card(1, 1, { picked: true, link: 'https://x.test' }), card(2, 2)]))

    if (view.kind !== 'cards') throw new Error('expected cards')
    expect(view.cards.every((item) => item.pickDisabled)).toBe(true)
    expect(view.reroll).toBeNull()
  })

  it('holds every button while an action is out', () => {
    const view = cardView(ready([card(1, 1)], { busy: { kind: 'pick', id: 1 } }))

    if (view.kind !== 'cards') throw new Error('expected cards')
    expect(view.cards[0]?.pickDisabled).toBe(true)
    expect(view.reroll?.disabled).toBe(true)
  })

  it('explains every refusal in one sentence (AC-28)', () => {
    for (const reason of [...CARD_REFUSALS, 'refused' as const, 'unreachable' as const]) {
      const copy = REFUSAL_COPY[reason]

      expect(copy.length).toBeGreaterThan(10)
      expect(cardView(ready([card(1, 1)], { notice: reason }))).toMatchObject({ notice: copy })
    }
  })
})

it('offers a retry only when an action could not reach the database', () => {
  expect(cardView(ready([card(1, 1)], { notice: 'unreachable' }))).toMatchObject({ canRetry: true })
  expect(cardView(ready([card(1, 1)], { notice: 'no_cards_left' }))).toMatchObject({ canRetry: false })
})

describe('History', () => {
  it('labels a Lagos date as written, without the device clock', () => {
    expect(dateLabel('2026-12-01')).toBe('Tue 1 Dec')
    expect(dateLabel('2027-02-28')).toBe('Sun 28 Feb')
  })

  it('gives one row per past date, newest first, naming only the pick (AC-30)', () => {
    const days = historyDays([
      { date: '2026-12-01', order: 1, picked: false, link: null, title: 'Seen only' },
      { date: '2026-12-01', order: 2, picked: true, link: 'https://youtu.be/a', title: 'Done' },
      { date: '2026-12-03', order: 1, picked: true, link: null, title: 'Open' },
      { date: '2026-12-02', order: 1, picked: false, link: null, title: 'Never picked' },
    ])

    expect(days).toEqual([
      { date: '2026-12-03', label: 'Thu 3 Dec', title: 'Open', link: null },
      { date: '2026-12-02', label: 'Wed 2 Dec', title: null, link: null },
      { date: '2026-12-01', label: 'Tue 1 Dec', title: 'Done', link: 'https://youtu.be/a' },
    ])
  })

  it('never turns a non-web value into a link', () => {
    const [day] = historyDays([
      { date: '2026-12-01', order: 1, picked: true, link: 'javascript:alert(1)', title: 'x' },
    ])

    expect(day?.link).toBeNull()
  })
})

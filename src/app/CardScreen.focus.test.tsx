// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { cardView, type CardState } from '@/app/card'
import { CardScreen } from '@/app/CardScreen'
import type { Card } from '@/data/cards'

const noop = (): void => undefined
const save = (): Promise<boolean> => Promise.resolve(true)

const card = (id: number, picked = false): Card => ({
  id,
  date: '2026-12-10',
  order: id,
  picked,
  link: null,
  title: `Topic ${id}`,
  angle: `Angle ${id}`,
})

const state = (cards: Card[], busy: CardState['busy'] = null): CardState => ({
  load: { kind: 'ready', date: '2026-12-10', cards, yesterday: null, streaks: null },
  busy,
  notice: null,
})

const screenFor = (s: CardState, onPick: (id: number) => void = noop, greeting: string | null = null) => (
  <CardScreen
    view={cardView(s)}
    greeting={greeting}
    dealtId={null}
    onDeal={noop}
    onPick={onPick}
    onSaveLink={save}
    onRetry={noop}
  />
)

afterEach(() => {
  cleanup()
})

describe('the card screen in a browser-like page', () => {
  it('keeps focus on a card picked from the keyboard once the pick is back (AC-56)', () => {
    const picked: number[] = []
    const { rerender } = render(screenFor(state([card(1), card(2)]), (id) => picked.push(id)))

    const button = screen.getAllByRole('button', { name: /^Pick this/ })[1]!
    button.focus()
    fireEvent.click(button)
    expect(picked).toEqual([2])

    // While the pick is out every pick button is disabled. A browser then
    // drops focus to the page; jsdom doesn't, so the test drops it itself.
    act(() => rerender(screenFor(state([card(1), card(2)], { kind: 'pick', id: 2 }))))
    act(() => (document.activeElement as HTMLElement | null)?.blur())
    expect(document.activeElement).toBe(document.body)
    act(() => rerender(screenFor(state([card(1), card(2, true)]))))

    expect(document.activeElement?.textContent).toBe('Picked')
  })

  it('leaves focus alone when the pick was refused', () => {
    const { rerender } = render(screenFor(state([card(1), card(2)])))

    const button = screen.getAllByRole('button', { name: /^Pick this/ })[1]!
    fireEvent.click(button)
    act(() => rerender(screenFor(state([card(1), card(2)], { kind: 'pick', id: 2 }))))
    const before = document.activeElement
    act(() => rerender(screenFor(state([card(1), card(2)]))))

    expect(document.activeElement).toBe(before)
  })

  it('leaves focus where the member put it if they moved on while the pick was out', () => {
    const { rerender } = render(screenFor(state([card(1), card(2)])))

    fireEvent.click(screen.getAllByRole('button', { name: /^Pick this/ })[1]!)
    act(() => rerender(screenFor(state([card(1), card(2)], { kind: 'pick', id: 2 }))))
    const elsewhere = screen.getAllByRole('button', { name: 'Hint' })[0]!
    act(() => elsewhere.focus())
    act(() => rerender(screenFor(state([card(1), card(2, true)]))))

    expect(document.activeElement).toBe(elsewhere)
  })

  it('draws the greeting first, above the streak line and the hero (AC-63)', () => {
    render(screenFor(state([]), noop, 'Hey there, Peace!'))

    const greeting = screen.getByText('Hey there, Peace!')
    const hero = screen.getByRole('heading', { level: 1 })
    expect(greeting.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

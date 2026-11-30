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

  it('greets as the hero at the start of the day, with the question beneath (AC-63)', () => {
    render(screenFor(state([]), noop, 'Hey there, Peace!'))

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Hey there, Peace!')
    const question = screen.getByText('What will you explain today?')
    expect(question.tagName).toBe('P')
    // Still one tap to the topic: the deal button is the next control.
    expect(screen.getByRole('button', { name: "Get today's topic" })).toBeTruthy()
  })

  it('drops the greeting once the day has cards (AC-63)', () => {
    render(screenFor(state([card(1)]), noop, 'Hey there, Peace!'))

    expect(screen.queryByText('Hey there, Peace!')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Your cards')
  })

  it('keeps the question as the hero without a name', () => {
    render(screenFor(state([]), noop, null))

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('What will you explain today?')
  })
})

import type { SupabaseClient } from '@supabase/supabase-js'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { App } from '@/app/App'
import { cardView, type CardState } from '@/app/card'
import { CardScreen } from '@/app/CardScreen'
import { HistoryList } from '@/app/HistoryList'
import { Sheet } from '@/app/Sheet'
import type { Card } from '@/data/cards'

const noop = (): void => undefined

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

const draw = (state: CardState) =>
  renderToStaticMarkup(
    <CardScreen view={cardView(state)} dealtId={null} onDeal={noop} onPick={noop} onRetry={noop} />,
  )

const ready = (cards: Card[]): CardState => ({
  load: { kind: 'ready', date: '2026-12-09', cards },
  busy: null,
  notice: null,
})

describe('the card screen markup', () => {
  it('offers one yellow deal button before any card', () => {
    const html = draw(ready([]))

    expect(html.match(/class="action"/g)).toHaveLength(1)
    expect(html).toContain("Get today&#x27;s topic")
    expect(html).toContain('role="status"')
  })

  it('shows titles with the angle behind a hint toggle (AC-26)', () => {
    const html = draw(ready([card(1, 1)]))

    expect(html).toContain('Topic 1')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('aria-controls="card-1-angle"')
    expect(html).toContain('aria-describedby="card-1-title"')
    expect(html).toMatch(/<p class="card__angle" id="card-1-angle" hidden="">Angle 1<\/p>/)
  })

  it('keeps yellow off the card list, so a pick is never mistaken for the main action', () => {
    expect(draw(ready([card(1, 1), card(2, 2)]))).not.toContain('class="action"')
  })

  it('marks the pick as pressed (AC-27)', () => {
    const html = draw(ready([card(1, 1, { picked: true }), card(2, 2)]))

    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Pick this instead')
    expect(html).toContain("Cards you don&#x27;t complete go back into your deck.")
  })

  it('shows the re-roll with the count left, and the line at three', () => {
    expect(draw(ready([card(1, 1)]))).toContain('2 left')
    const full = draw(ready([card(1, 1), card(2, 2), card(3, 3)]))

    expect(full).not.toContain('Show me another')
    expect(full).toContain('all three for today')
  })

  it('puts a refusal in the live region (AC-28)', () => {
    const html = draw({ ...ready([card(1, 1)]), notice: 'no_cards_left' })

    expect(html).toMatch(/role="status"[^>]*>That&#x27;s all three cards for today/)
  })
})

describe('the app on first paint', () => {
  it('only reads on open: the first frame is loading and nothing is dealt (AC-24)', () => {
    const calls: string[] = []
    const client = {
      rpc: (name: string) => {
        calls.push(name)
        return Promise.resolve({ data: null, error: null })
      },
    } as unknown as SupabaseClient

    const html = renderToStaticMarkup(<App client={client} />)

    expect(html).toContain('aria-busy="true"')
    expect(calls).not.toContain('deal_card')
  })
})

describe('History', () => {
  it('draws a sheet as a dialog labelled by its heading', () => {
    const html = renderToStaticMarkup(
      <Sheet id="s" open={false} title="Your days" headingRef={{ current: null }} returnFocusRef={{ current: null }} onClose={noop}>
        <p>body</p>
      </Sheet>,
    )

    expect(html).toContain('<dialog id="s" class="sheet glass" aria-labelledby="s-heading">')
    expect(html).toContain('id="s-heading"')
    expect(html).toContain('>Close</button>')
  })

  it('lists each day with its link opening safely in a new tab, or "Not completed"', () => {
    const html = renderToStaticMarkup(
      <HistoryList
        load={{
          kind: 'ready',
          days: [
            { date: '2026-12-02', label: 'Wed 2 Dec', title: null, link: null },
            { date: '2026-12-01', label: 'Tue 1 Dec', title: 'Done', link: 'https://youtu.be/a' },
          ],
        }}
        onRetry={noop}
      />,
    )

    expect(html).toContain('No card picked')
    expect(html).toContain('Not completed')
    expect(html).toContain('href="https://youtu.be/a" target="_blank" rel="noopener noreferrer"')
    expect(html).toContain('<time dateTime="2026-12-01">')
  })

  it('says so in one line when there is nothing yet', () => {
    expect(renderToStaticMarkup(<HistoryList load={{ kind: 'ready', days: [] }} onRetry={noop} />)).toContain(
      'Your finished days will show up here.',
    )
  })
})

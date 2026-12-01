import type { SupabaseClient } from '@supabase/supabase-js'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { App } from '@/app/App'
import { cardView, type CardState, type DayCards } from '@/app/card'
import { CardScreen } from '@/app/CardScreen'
import { HistoryList } from '@/app/HistoryList'
import { Sheet } from '@/app/Sheet'
import type { Card, Streaks } from '@/data/cards'

const noop = (): void => undefined
const save = (): Promise<boolean> => Promise.resolve(true)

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
    <CardScreen
      view={cardView(state)}
      dealtId={null}
      onDeal={noop}
      onPick={noop}
      onSaveLink={save}
      onRetry={noop}
    />,
  )

const ready = (cards: Card[], yesterday: DayCards | null = null, streaks: Streaks | null = null): CardState => ({
  load: { kind: 'ready', date: '2026-12-09', cards, yesterday, streaks },
  busy: null,
  notice: null,
})

const yellows = (html: string) => html.match(/class="action"/g)?.length ?? 0

describe('the card screen markup', () => {
  it('shows the streak as quiet text above the hero, one sentence to a screen reader', () => {
    const html = draw(ready([], null, { current: 0, longest: 5 }))

    expect(html.indexOf('class="streak"')).toBeGreaterThan(-1)
    expect(html.indexOf('class="streak"')).toBeLessThan(html.indexOf('class="hero"'))
    expect(html).toContain('<span aria-hidden="true">Streak 0 · Best 5</span>')
    expect(html).toContain('<span class="visually-hidden">Current streak 0 days, best 5 days.</span>')
    expect(html).toContain('<p class="streak__note">Fresh start: today&#x27;s link makes it 1.</p>')
    // The streak never takes the yellow.
    expect(yellows(html)).toBe(1)
  })

  it('leaves the streak out when it could not be read', () => {
    expect(draw(ready([]))).not.toContain('class="streak"')
  })

  it('offers one yellow deal button before any card', () => {
    const html = draw(ready([]))

    expect(yellows(html)).toBe(1)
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

  it('keeps yellow off a card list with no pick', () => {
    expect(yellows(draw(ready([card(1, 1), card(2, 2)])))).toBe(0)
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

describe('the link box (AC-34 to AC-37)', () => {
  it('gives the picked card a labelled URL field and the one yellow Save', () => {
    const html = draw(ready([card(1, 1, { picked: true }), card(2, 2)]))

    expect(html).toContain('<label class="field__label" for="card-1-link">Your video link</label>')
    expect(html).toContain('type="url"')
    expect(html).toContain('inputMode="url"')
    expect(yellows(html)).toBe(1)
    expect(html).toMatch(/<button class="action" type="submit">Save link<\/button>/)
  })

  it('shows the done state with Watch and Edit, and no remove (AC-36)', () => {
    const html = draw(ready([card(1, 1, { picked: true, link: 'https://vm.tiktok.com/x/' }), card(2, 2)]))

    expect(html).toContain('Done for today')
    expect(html).toContain('href="https://vm.tiktok.com/x/" target="_blank" rel="noopener noreferrer"')
    expect(html).toContain('Edit link')
    expect(html).toContain('until noon tomorrow')
    expect(html).not.toMatch(/remove|delete/i)
    expect(html).not.toContain('Show me another')
    expect(html).not.toContain('aria-pressed')
    expect(html).not.toContain('go back into your deck.')
  })

  it('folds the other cards behind one line and a "Show them" toggle (AC-37)', () => {
    const html = draw(ready([card(1, 1, { picked: true, link: 'https://x.test/v' }), card(2, 2), card(3, 3)]))

    expect(html).toContain('The other 2 cards went back into your deck.')
    expect(html).toMatch(/<button class="chip" type="button" aria-expanded="false" aria-controls="day-today-others">Show them<\/button>/)
    expect(html).toMatch(/<ol class="cards" id="day-today-others" hidden="">/)
    expect(html).toContain('card glass card--rest')
    expect(html).not.toContain('aria-pressed')
  })
})

describe('the overnight case (AC-38)', () => {
  const open = (cards: Card[]): DayCards => ({ date: '2026-12-08', cards })

  it('draws a Yesterday section above today, and still only one yellow', () => {
    const html = draw(ready([], open([card(5, 1, { date: '2026-12-08', picked: true })])))

    expect(html.indexOf('Yesterday')).toBeLessThan(html.indexOf('Get today'))
    expect(html).toContain('Still open until noon today.')
    expect(yellows(html)).toBe(1)
    expect(html).toMatch(/<button class="action" type="submit">Save link<\/button>/)
  })

  it('says "Done for yesterday" once its link is saved during this visit (AC-68)', () => {
    const html = draw({
      ...ready([], open([card(5, 1, { date: '2026-12-08', picked: true, link: 'https://x.test' })])),
      kept: '2026-12-08',
    })

    expect(html).toContain('Done for yesterday')
    expect(html).toContain('until noon today')
    expect(yellows(html)).toBe(1)
  })

  it('greets by name in a morning whose yesterday is already done (AC-68)', () => {
    const html = renderToStaticMarkup(
      <CardScreen
        view={cardView(ready([], open([card(5, 1, { date: '2026-12-08', picked: true, link: 'https://x.test' })])))}
        greeting="Hey there, Peace!"
        dealtId={null}
        onDeal={noop}
        onPick={noop}
        onSaveLink={save}
        onRetry={noop}
      />,
    )

    expect(html).toContain('<h1 class="hero">Hey there, Peace!</h1>')
    expect(html).not.toContain('Yesterday')
    expect(html).not.toContain('Done for yesterday')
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

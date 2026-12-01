import { describe, expect, it } from 'vitest'

import {
  cardView,
  cleanLink,
  COPY,
  dateLabel,
  firstName,
  foldedLine,
  greeting,
  GREETINGS,
  historyDays,
  INITIAL_CARD_STATE,
  linkProblem,
  REFUSAL_COPY,
  streakView,
  type CardState,
  type CardView,
  type DayCards,
  type DayView,
  type TodayView,
} from '@/app/card'
import { CARD_REFUSALS, type Card, type Streaks } from '@/data/cards'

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

const ready = (
  cards: Card[],
  extra: Partial<CardState> = {},
  yesterday: DayCards | null = null,
  streaks: Streaks | null = null,
): CardState => ({
  load: { kind: 'ready', date: '2026-12-09', cards, yesterday, streaks },
  busy: null,
  notice: null,
  ...extra,
})

type Ready = Extract<CardView, { kind: 'ready' }>
type TodayCards = Extract<TodayView, { kind: 'cards' }>

function readyView(view: CardView): Ready {
  if (view.kind !== 'ready') throw new Error(`expected ready, got ${view.kind}`)
  return view
}

function todayCards(view: CardView): TodayCards {
  const today = readyView(view).today
  if (today.kind !== 'cards') throw new Error('expected cards today')
  return today
}

const items = (day: DayView) => day.items

describe('the card screen', () => {
  it('waits while today is read, and offers a retry when it cannot be', () => {
    expect(cardView(INITIAL_CARD_STATE)).toEqual({ kind: 'loading' })
    expect(cardView({ ...INITIAL_CARD_STATE, load: { kind: 'failed' } })).toEqual({
      kind: 'failed',
      message: COPY.loadFailed,
    })
  })

  it('with no cards yet, offers the one yellow deal button (AC-24)', () => {
    expect(readyView(cardView(ready([]))).today).toEqual({
      kind: 'empty',
      dealLabel: COPY.deal,
      disabled: false,
      primary: true,
    })
  })

  it('disables the deal button while a deal is out', () => {
    expect(readyView(cardView(ready([], { busy: { kind: 'deal' } }))).today).toMatchObject({
      dealLabel: COPY.dealing,
      disabled: true,
    })
  })

  it('shows every revealed card in dealt order, with re-rolls left (AC-25)', () => {
    const today = todayCards(cardView(ready([card(9, 2), card(4, 1)])))

    expect(items(today.day).map((item) => item.card.id)).toEqual([4, 9])
    expect(today.reroll).toEqual({ label: COPY.reroll, left: 1, disabled: false })
    expect(today.allDealt).toBe(false)
  })

  it('removes the re-roll at three cards and says so', () => {
    expect(todayCards(cardView(ready([card(1, 1), card(2, 2), card(3, 3)])))).toMatchObject({
      reroll: null,
      allDealt: true,
    })
  })

  it('marks the pick and offers a switch on the others (AC-27)', () => {
    const today = todayCards(cardView(ready([card(1, 1), card(2, 2, { picked: true })])))

    expect(items(today.day).map((item) => item.pick?.label)).toEqual([COPY.switchTo, COPY.picked])
  })

  it('offers a plain pick before anything is picked, and no link box', () => {
    const [item] = items(todayCards(cardView(ready([card(1, 1)]))).day)

    expect(item?.pick?.label).toBe(COPY.pick)
    expect(item?.link).toBeNull()
  })

  it('holds every button while an action is out', () => {
    const today = todayCards(cardView(ready([card(1, 1)], { busy: { kind: 'pick', id: 1 } })))

    expect(items(today.day)[0]?.pick?.disabled).toBe(true)
    expect(today.reroll?.disabled).toBe(true)
  })

  it('explains every refusal in one sentence (AC-28, AC-39)', () => {
    for (const reason of [...CARD_REFUSALS, 'refused' as const, 'unreachable' as const]) {
      const copy = REFUSAL_COPY[reason]

      expect(copy.length).toBeGreaterThan(10)
      expect(readyView(cardView(ready([card(1, 1)], { notice: reason }))).notice).toBe(copy)
    }
  })

  it('offers a retry only when an action could not reach the database', () => {
    expect(readyView(cardView(ready([card(1, 1)], { notice: 'unreachable' }))).canRetry).toBe(true)
    expect(readyView(cardView(ready([card(1, 1)], { notice: 'no_cards_left' }))).canRetry).toBe(false)
  })
})

describe('the link (AC-34, AC-36, AC-37)', () => {
  it('gives the picked card, and only it, a link box with the yellow Save', () => {
    const today = todayCards(cardView(ready([card(1, 1, { picked: true }), card(2, 2)])))

    expect(items(today.day)[0]?.link).toEqual({ saved: null, primary: true, saving: false, disabled: false })
    expect(items(today.day)[1]?.link).toBeNull()
  })

  it('shows "saving" on the card whose link is out', () => {
    const today = todayCards(cardView(ready([card(1, 1, { picked: true })], { busy: { kind: 'link', id: 1 } })))

    expect(items(today.day)[0]?.link).toMatchObject({ saving: true, disabled: true })
  })

  it('locks the day once a link is saved: no picks, no re-roll (rule 10)', () => {
    const today = todayCards(
      cardView(ready([card(1, 1, { picked: true, link: 'https://x.test/v' }), card(2, 2)])),
    )

    expect(today.day.done).toBe(true)
    expect([...items(today.day), ...today.day.folded].every((item) => item.pick === null)).toBe(true)
    expect(items(today.day)[0]?.link?.saved).toBe('https://x.test/v')
    expect(today.reroll).toBeNull()
    expect(today.allDealt).toBe(false)
  })

  it('folds the unpicked cards behind one line once the day is done (AC-37)', () => {
    const done = [card(1, 1), card(2, 2, { picked: true, link: 'https://x.test/v' }), card(3, 3)]
    const today = todayCards(cardView(ready(done)))

    expect(items(today.day).map((item) => item.card.id)).toEqual([2])
    expect(today.day.folded.map((item) => item.card.id)).toEqual([1, 3])
    expect(today.day.folded.every((item) => item.pick === null && item.link === null)).toBe(true)
    expect(foldedLine(2)).toBe('The other 2 cards went back into your deck.')
    expect(foldedLine(1)).toBe('The other card went back into your deck.')
  })

  it('never folds before the day is done', () => {
    const today = todayCards(cardView(ready([card(1, 1, { picked: true }), card(2, 2)])))

    expect(today.day.folded).toEqual([])
    expect(items(today.day)).toHaveLength(2)
  })

})

describe('the overnight case (AC-38)', () => {
  const yesterday = (cards: Card[]): DayCards => ({ date: '2026-12-08', cards })

  it('shows yesterday above today while it is open and has cards', () => {
    const view = readyView(cardView(ready([], {}, yesterday([card(5, 1, { date: '2026-12-08', picked: true })]))))

    expect(view.yesterday?.which).toBe('yesterday')
    expect(view.yesterday?.date).toBe('2026-12-08')
  })

  it('draws no yesterday when it is closed or had no cards', () => {
    expect(readyView(cardView(ready([]))).yesterday).toBeNull()
    expect(readyView(cardView(ready([], {}, yesterday([])))).yesterday).toBeNull()
  })

  it("gives yesterday's unsaved link the one yellow, and today's deal goes quiet", () => {
    const view = readyView(cardView(ready([], {}, yesterday([card(5, 1, { picked: true })]))))

    expect(view.yesterday?.items[0]?.link?.primary).toBe(true)
    expect(view.today).toMatchObject({ kind: 'empty', primary: false })
  })

  it("never makes a done yesterday's Save yellow beside today's (editing it)", () => {
    const view = readyView(
      cardView(ready([], { kept: '2026-12-08' }, yesterday([card(5, 1, { picked: true, link: 'https://x.test' })]))),
    )

    expect(view.yesterday?.items[0]?.link?.primary).toBe(false)
    expect(view.today).toMatchObject({ primary: true })
  })

  it("gives today's Save the yellow back once yesterday is done or has no pick", () => {
    const done = readyView(
      cardView(ready([card(1, 1, { picked: true })], {}, yesterday([card(5, 1, { picked: true, link: 'https://x.test' })]))),
    )
    const unpicked = readyView(cardView(ready([], {}, yesterday([card(5, 1)]))))

    expect(todayCards(done).day.items[0]?.link?.primary).toBe(true)
    expect(unpicked.today).toMatchObject({ primary: true })
  })
})

describe('the morning until noon (AC-68)', () => {
  const yesterday = (cards: Card[]): DayCards => ({ date: '2026-12-08', cards })
  const doneYesterday = yesterday([card(5, 1, { picked: true, link: 'https://x.test' }), card(6, 2)])

  it('draws no yesterday once it is done, so the morning looks like the afternoon', () => {
    const view = readyView(cardView(ready([], {}, doneYesterday)))

    expect(view.yesterday).toBeNull()
    expect(view.today).toMatchObject({ kind: 'empty', primary: true })
  })

  it('still draws a yesterday that is open and not done: picked, or only dealt', () => {
    expect(readyView(cardView(ready([], {}, yesterday([card(5, 1, { picked: true })])))).yesterday).not.toBeNull()
    expect(readyView(cardView(ready([], {}, yesterday([card(5, 1)])))).yesterday).not.toBeNull()
  })

  it('keeps a yesterday saved during this visit, done, instead of hiding it', () => {
    const view = readyView(cardView(ready([], { kept: '2026-12-08' }, doneYesterday)))

    expect(view.yesterday?.done).toBe(true)
  })

  it('keeps only the yesterday that was saved, not a later one', () => {
    expect(readyView(cardView(ready([], { kept: '2026-12-07' }, doneYesterday))).yesterday).toBeNull()
  })
})

describe('link rules (AC-35, AC-39)', () => {
  it('keeps a clean link as it is, trimmed', () => {
    expect(cleanLink('  https://vm.tiktok.com/ZMabc123/  ')).toBe('https://vm.tiktok.com/ZMabc123/')
  })

  it('cuts share text to its first web address', () => {
    expect(cleanLink('Check out my video! https://vm.tiktok.com/ZMabc123/ #fyp')).toBe(
      'https://vm.tiktok.com/ZMabc123/',
    )
    expect(cleanLink('Watch this: https://www.instagram.com/reel/C1x2y3/?igsh=abc.')).toBe(
      'https://www.instagram.com/reel/C1x2y3/?igsh=abc',
    )
    expect(cleanLink('(https://youtu.be/abc)')).toBe('https://youtu.be/abc')
  })

  it('leaves text with no web address alone, for the rules to refuse', () => {
    expect(cleanLink('  my video  ')).toBe('my video')
  })

  it('checks the same shapes as set_link()', () => {
    expect(linkProblem('   ')).toBe('link_blank')
    expect(linkProblem(`https://x.test/${'a'.repeat(2048)}`)).toBe('link_too_long')
    expect(linkProblem('tiktok.com/@me/video/1')).toBe('link_not_web')
    expect(linkProblem('https://x.test/a b')).toBe('link_not_web')
    expect(linkProblem('javascript:alert(1)')).toBe('link_not_web')
    expect(linkProblem('https://vm.tiktok.com/ZMabc123/')).toBeNull()
    // Counted in characters as Postgres counts them: emoji are one each.
    expect(linkProblem(`https://x.test/${'🎥'.repeat(2000)}`)).toBeNull()
  })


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

describe('the streak line (AC-44 to AC-46)', () => {
  it('invites before the first link, with no numbers', () => {
    expect(streakView({ current: 0, longest: 0 })).toEqual({ line: COPY.streakNone, spoken: COPY.streakNone, note: null })
  })

  it('says "day" for one and "days" for more, as one spoken sentence', () => {
    expect(streakView({ current: 1, longest: 1 })).toEqual({
      line: 'Streak 1 day · Best 1',
      spoken: 'Current streak 1 day, best 1 day.',
      note: null,
    })
    expect(streakView({ current: 5, longest: 7 })).toEqual({
      line: 'Streak 5 days · Best 7',
      spoken: 'Current streak 5 days, best 7 days.',
      note: null,
    })
  })

  it('after a break shows the numbers and a fresh start, never the missed day', () => {
    const view = streakView({ current: 0, longest: 5 })

    expect(view).toEqual({ line: 'Streak 0 · Best 5', spoken: 'Current streak 0 days, best 5 days.', note: COPY.freshStart })
    expect(JSON.stringify(view)).not.toMatch(/miss/i)
  })

  it('hides the line when the streaks could not be read, and the cards still show', () => {
    const missing = readyView(cardView(ready([card(1, 1)])))
    const shown = readyView(cardView(ready([card(1, 1)], {}, null, { current: 2, longest: 3 })))

    expect(missing.streak).toBeNull()
    expect(missing.today.kind).toBe('cards')
    expect(shown.streak?.line).toBe('Streak 2 days · Best 3')
  })
})

describe('greeting (AC-63)', () => {
  it('greets by the first word of the Google name', () => {
    expect(firstName('Peace Adeyemi', 'peace.a@gmail.com')).toBe('Peace')
    expect(firstName('  Gabriel  ', 'gabe@gmail.com')).toBe('Gabriel')
    // A first name that happens to be the email's local part still greets.
    expect(firstName('Gift Okafor', 'gift@gmail.com')).toBe('Gift')
  })

  it('has no first name when the database fell back to the email', () => {
    expect(firstName('peace.a', 'peace.a@gmail.com')).toBeNull()
    expect(firstName('   ', 'x@gmail.com')).toBeNull()
  })

  it('says one opening all day and moves to the next one the next day', () => {
    const day1 = greeting('Peace', '2026-12-10')
    expect(greeting('Peace', '2026-12-10')).toBe(day1)
    expect(greeting('Peace', '2026-12-11')).not.toBe(day1)
    expect(day1).toMatch(/^.+, Peace!$/)
  })

  it('uses all seven openings over seven days', () => {
    const openings = new Set(
      ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16'].map(
        (date) => greeting('Gift', date)?.replace(', Gift!', ''),
      ),
    )
    expect([...openings].sort()).toEqual([...GREETINGS].sort())
  })

  it('draws nothing without a name or with a malformed date', () => {
    expect(greeting(null, '2026-12-10')).toBeNull()
    expect(greeting('Peace', 'soon')).toBeNull()
  })
})

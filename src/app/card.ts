/**
 * The daily card screen's rules and copy (spec 0014, AC-24 to AC-30 and
 * AC-34 to AC-39, and the streak line, AC-44 to AC-46).
 *
 * Pure: the hook in `useDailyCards.ts` holds the state and talks to the
 * database; this file turns that state into what the screen shows, so every
 * state can be checked without a browser. The database decides every rule;
 * the screen only follows the rows it read back.
 */

import type { Card, CardRefusal, PastCard, Streaks } from '@/data/cards'

/** At most three cards per member per Lagos date (rule 5). */
export const CARDS_PER_DAY = 3

/** The longest link `set_link()` accepts. */
export const LINK_MAX = 2048

export interface DayCards {
  readonly date: string
  readonly cards: readonly Card[]
}

export type CardLoad =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | {
      readonly kind: 'ready'
      readonly date: string
      readonly cards: readonly Card[]
      /** Yesterday's cards while `yesterday_open()` says so (AC-38). */
      readonly yesterday: DayCards | null
      /** From `my_streaks()`; null when that read failed (AC-46). */
      readonly streaks: Streaks | null
    }

export type Busy =
  | null
  | { readonly kind: 'deal' }
  | { readonly kind: 'pick'; readonly id: number }
  | { readonly kind: 'link'; readonly id: number }

export interface CardState {
  readonly load: CardLoad
  readonly busy: Busy
  /** The last refusal, explained until the next action. */
  readonly notice: CardRefusal | null
  /**
   * The date of a yesterday whose link was saved during this visit: it stays
   * on screen, "Done for yesterday", instead of vanishing on Save (AC-68).
   * Kept in memory only, never stored.
   */
  readonly kept?: string | null
}

export const INITIAL_CARD_STATE: CardState = { load: { kind: 'loading' }, busy: null, notice: null }

/** One sentence per refusal (AC-28, AC-39). */
export const REFUSAL_COPY: Record<CardRefusal, string> = {
  no_cards_left: "That's all three cards for today. Another device may have drawn the last one.",
  deck_empty: 'Your deck has no topics left. Let the organiser know.',
  no_such_card: "That card isn't in your list any more, so the list has been refreshed.",
  topic_used: 'That topic has already been completed. Pick another card.',
  pick_locked: "This day's pick is locked because a link has been saved.",
  window_closed: 'That day has closed. Picks and links close at noon the next day.',
  not_a_member: "This account isn't a member any more. Sign out and sign in again.",
  link_blank: 'Paste the link to your video first.',
  link_too_long: "That's too long to be a video's web address.",
  link_not_web: 'Paste the web address of your video, starting with https://.',
  not_picked: 'Pick this card before adding its link.',
  link_permanent: 'A saved link can be changed, but not removed.',
  refused: "That didn't go through, so the list has been refreshed.",
  unreachable: "Couldn't reach Anansi's Web. Check your connection and try again.",
}

export const COPY = {
  hero: 'What will you explain today?',
  deal: "Get today's topic",
  dealing: 'Getting your topic…',
  reroll: 'Show me another',
  rerolling: 'Getting another…',
  allDealt: "That's all three for today. Pick the one you'll explain.",
  returns: "Cards you don't complete go back into your deck.",
  hint: 'Hint',
  pick: 'Pick this',
  switchTo: 'Pick this instead',
  picked: 'Picked',
  loadFailed: "Couldn't load today's cards.",
  streakNone: 'Your streak starts with your first link.',
  freshStart: "Fresh start: today's link makes it 1.",
  retry: 'Try again',
  todayHeading: "Today's cards",
  yesterdayHeading: 'Yesterday',
  yesterdayNote: 'Still open until noon today.',
  linkLabel: 'Your video link',
  linkPlaceholder: 'https://',
  showOthers: 'Show them',
  hideOthers: 'Hide them',
  save: 'Save link',
  saveEdit: 'Save',
  saving: 'Saving…',
  cancel: 'Cancel',
  edit: 'Edit link',
  watch: 'Watch the video',
  doneToday: 'Done for today',
  doneYesterday: 'Done for yesterday',
  editUntilToday: 'You can change the link until noon tomorrow.',
  editUntilYesterday: 'You can change the link until noon today.',
  trimmed: 'Kept just the link from what you pasted.',
} as const

/**
 * The greeting at the top of the card screen (spec 0014, AC-63): one of seven
 * openings, the same all day and a different one the next, before the
 * member's first name. The owner asked for seven; the wording is the agent's
 * proposal (2026-11-30) and is his to change here.
 */
export const GREETINGS = [
  'Hey there',
  'Welcome back',
  'Good to see you',
  'Hello',
  'Hi',
  "Let's go",
  'Ready when you are',
] as const

/**
 * The first word of the member's name as their Google account gives it, or
 * null when there is no usable name (the database falls back to the part of
 * the email before the @, which is no one's first name).
 */
export function firstName(displayName: string, email: string): string | null {
  const whole = displayName.trim()
  const first = whole.split(/\s+/)[0] ?? ''

  // Compare the whole name: "Gift Okafor" at gift@gmail.com is still Gift.
  if (first === '' || whole.toLowerCase() === email.split('@')[0]?.toLowerCase()) {
    return null
  }

  return first
}

/**
 * "Hey there, Peace!" for a Lagos date (`YYYY-MM-DD`, from the database),
 * or null when there is no first name to greet. The date picks the opening,
 * so every read on one day says the same thing.
 */
export function greeting(name: string | null, date: string): string | null {
  const [year, month, day] = date.split('-').map(Number)

  if (name === null || year === undefined || month === undefined || day === undefined) {
    return null
  }

  const days = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)

  if (!Number.isFinite(days)) {
    return null
  }

  const opening = GREETINGS[((days % GREETINGS.length) + GREETINGS.length) % GREETINGS.length]
  return `${opening}, ${name}!`
}

/** The line a completed day shows in place of its unpicked cards (AC-37). */
export function foldedLine(count: number): string {
  return count === 1
    ? 'The other card went back into your deck.'
    : `The other ${count} cards went back into your deck.`
}

/** The re-roll control's state, or `null` when it is not shown. */
export interface Reroll {
  readonly label: string
  readonly left: number
  readonly disabled: boolean
}

/** The link part of the picked card (AC-34, AC-36). */
export interface LinkView {
  /** The saved link, or `null` before the first save. */
  readonly saved: string | null
  /** This Save button is the screen's one yellow. */
  readonly primary: boolean
  readonly saving: boolean
  readonly disabled: boolean
}

export interface CardItem {
  readonly card: Card
  /** `null` once the day's pick is locked by a link (rule 10). */
  readonly pick: { readonly label: string; readonly disabled: boolean } | null
  /** Only on the picked card. */
  readonly link: LinkView | null
}

export interface DayView {
  readonly which: 'today' | 'yesterday'
  readonly date: string
  /** Cards drawn in full, in dealt order. */
  readonly items: readonly CardItem[]
  /** A link has been saved: the day is complete. */
  readonly done: boolean
  /**
   * Once the day is done, the unpicked cards, folded behind one line and a
   * "Show them" tap (AC-37, owner 2026-11-30); empty before that.
   */
  readonly folded: readonly CardItem[]
}

export type TodayView =
  | {
      readonly kind: 'empty'
      readonly dealLabel: string
      readonly disabled: boolean
      /** The deal button is the screen's one yellow. */
      readonly primary: boolean
    }
  | {
      readonly kind: 'cards'
      readonly day: DayView
      readonly reroll: Reroll | null
      readonly allDealt: boolean
    }

export type CardView =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed'; readonly message: string }
  | {
      readonly kind: 'ready'
      readonly yesterday: DayView | null
      readonly today: TodayView
      readonly notice: string | null
      /** An action could not reach the database: offer to read again. */
      readonly canRetry: boolean
      /** The streak line, or null when it could not be read (AC-44 to AC-46). */
      readonly streak: StreakView | null
    }

/** The quiet streak line at the top of the screen (AC-44, AC-45). */
export interface StreakView {
  /** What is shown. */
  readonly line: string
  /** The same, as one sentence for a screen reader. */
  readonly spoken: string
  /** After a break, one forward-looking line (owner's choice B, 2026-11-30). */
  readonly note: string | null
}

const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`

/**
 * The streak line. No links ever: one sentence of invitation. A broken
 * streak: the numbers and a fresh-start line, never the missed day itself.
 */
export function streakView(streaks: Streaks | null): StreakView | null {
  if (streaks === null) {
    return null
  }

  const { current, longest } = streaks

  if (longest === 0) {
    return { line: COPY.streakNone, spoken: COPY.streakNone, note: null }
  }

  return {
    line: current === 0 ? `Streak 0 · Best ${longest}` : `Streak ${days(current)} · Best ${longest}`,
    spoken: `Current streak ${days(current)}, best ${days(longest)}.`,
    note: current === 0 ? COPY.freshStart : null,
  }
}

function dayView(which: DayView['which'], day: DayCards, busy: Busy, primary: boolean): DayView {
  const cards = [...day.cards].sort((a, b) => a.order - b.order)
  const anyPicked = cards.some((card) => card.picked)
  // A saved link locks the day's pick (rule 10).
  const done = cards.some((card) => card.link !== null)
  const item = (card: Card): CardItem => ({
      card,
      pick: done
        ? null
        : {
            label: card.picked ? COPY.picked : anyPicked ? COPY.switchTo : COPY.pick,
            disabled: busy !== null,
          },
      link: card.picked
        ? {
            saved: card.link,
            primary,
            saving: busy?.kind === 'link' && busy.id === card.id,
            disabled: busy !== null,
          }
        : null,
  })

  return {
    which,
    date: day.date,
    done,
    items: cards.filter((card) => !done || card.picked).map(item),
    folded: done ? cards.filter((card) => !card.picked).map(item) : [],
  }
}

/**
 * What the screen shows. The cards are always the rows read back from the
 * database, so a refresh, a second tab and a second device all agree.
 */
export function cardView(state: CardState): CardView {
  const { load, busy, notice } = state

  if (load.kind === 'loading') {
    return { kind: 'loading' }
  }

  if (load.kind === 'failed') {
    return { kind: 'failed', message: COPY.loadFailed }
  }

  const dealing = busy?.kind === 'deal'
  // One yellow per screen: overnight, yesterday's unsaved link has the
  // nearer deadline, so its Save button takes the yellow from today.
  const yesterdayWaits =
    load.yesterday !== null && load.yesterday.cards.some((card) => card.picked && card.link === null)
  // Until noon yesterday stays open (AC-64), but a yesterday already done has
  // nothing left to do, so the morning looks like the afternoon: the greeting,
  // then today (AC-68). One saved during this visit stays, so Save never makes
  // the card vanish under the member's thumb.
  const yesterdayDone = load.yesterday !== null && load.yesterday.cards.some((card) => card.link !== null)
  const yesterday =
    load.yesterday === null ||
    load.yesterday.cards.length === 0 ||
    (yesterdayDone && load.yesterday.date !== state.kept)
      ? null
      : dayView('yesterday', load.yesterday, busy, yesterdayWaits)

  let today: TodayView

  if (load.cards.length === 0) {
    today = {
      kind: 'empty',
      dealLabel: dealing ? COPY.dealing : COPY.deal,
      disabled: busy !== null,
      primary: !yesterdayWaits,
    }
  } else {
    const day = dayView('today', { date: load.date, cards: load.cards }, busy, !yesterdayWaits)
    const left = Math.max(0, CARDS_PER_DAY - load.cards.length)

    today = {
      kind: 'cards',
      day,
      reroll:
        left === 0 || day.done
          ? null
          : { label: dealing ? COPY.rerolling : COPY.reroll, left, disabled: busy !== null },
      allDealt: left === 0 && !day.done,
    }
  }

  return {
    kind: 'ready',
    yesterday,
    today,
    notice: notice === null ? null : REFUSAL_COPY[notice],
    canRetry: notice === 'unreachable',
    streak: streakView(load.streaks),
  }
}

const WEB_LINK = /^https?:\/\/\S+$/i

/**
 * A pasted video link, cleaned (AC-35): trimmed, and when it is share text
 * ("Check out my video! https://..."), cut to its first web address without
 * trailing punctuation. Text with no web address comes back trimmed.
 */
export function cleanLink(raw: string): string {
  const text = raw.trim()

  if (WEB_LINK.test(text)) {
    return text
  }

  const found = /https?:\/\/[^\s<>"'“”‘’]+/i.exec(text)?.[0]

  return found === undefined ? text : found.replace(/[.,;:!?)\]}]+$/, '')
}

/** The same three shape rules as `set_link()`, checked before sending (AC-39). */
export function linkProblem(link: string): 'link_blank' | 'link_too_long' | 'link_not_web' | null {
  const text = link.trim()

  if (text === '') {
    return 'link_blank'
  }

  // Characters as Postgres counts them (code points), not UTF-16 units.
  if ([...text].length > LINK_MAX) {
    return 'link_too_long'
  }

  return WEB_LINK.test(text) ? null : 'link_not_web'
}

/** One past date in History (AC-30). */
export interface HistoryDay {
  readonly date: string
  /** "Mon 30 Nov", from the Lagos date itself, never the device clock. */
  readonly label: string
  /** The picked card's title, or `null` when nothing was picked that day. */
  readonly title: string | null
  /** A web link to open, or `null` when the day was not completed. */
  readonly link: string | null
}

/** Formats a `YYYY-MM-DD` date as written, with no time zone shift. */
export function dateLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]

  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

/**
 * One row per past date that has cards, newest first. Only the picked card is
 * named; cards seen but not picked went back into the deck and are not listed.
 */
export function historyDays(cards: readonly PastCard[]): HistoryDay[] {
  const byDate = new Map<string, PastCard[]>()

  for (const card of cards) {
    byDate.set(card.date, [...(byDate.get(card.date) ?? []), card])
  }

  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, day]) => {
      const picked = day.find((card) => card.picked) ?? null
      const link = picked?.link ?? null

      return {
        date,
        label: dateLabel(date),
        title: picked?.title ?? null,
        // The database only stores web links; this guard keeps any other
        // value from ever becoming a live href.
        link: link !== null && WEB_LINK.test(link) ? link : null,
      }
    })
}

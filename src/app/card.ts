/**
 * The daily card screen's rules and copy (spec 0014, AC-24 to AC-30).
 *
 * Pure: the hook in `useDailyCards.ts` holds the state and talks to the
 * database; this file turns that state into what the screen shows, so every
 * state can be checked without a browser. The database decides every rule;
 * the screen only follows the rows it read back.
 */

import type { Card, CardRefusal, PastCard } from '@/data/cards'

/** At most three cards per member per Lagos date (rule 5). */
export const CARDS_PER_DAY = 3

export type CardLoad =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'ready'; readonly date: string; readonly cards: readonly Card[] }

export type Busy = null | { readonly kind: 'deal' } | { readonly kind: 'pick'; readonly id: number }

export interface CardState {
  readonly load: CardLoad
  readonly busy: Busy
  /** The last refusal, explained until the next action. */
  readonly notice: CardRefusal | null
}

export const INITIAL_CARD_STATE: CardState = { load: { kind: 'loading' }, busy: null, notice: null }

/** One sentence per refusal (AC-28). */
export const REFUSAL_COPY: Record<CardRefusal, string> = {
  no_cards_left: "That's all three cards for today. Another device may have drawn the last one.",
  deck_empty: 'Your deck has no topics left. Let the organiser know.',
  no_such_card: "That card isn't in your list any more, so the list has been refreshed.",
  topic_used: 'That topic has already been completed. Pick another card.',
  pick_locked: "Today's pick is locked because a link has been saved.",
  window_closed: 'That day has closed. Picks and links close at 06:00 the next morning.',
  not_a_member: "This account isn't a member any more. Sign out and sign in again.",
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
  retry: 'Try again',
} as const

/** The re-roll control's state, or `null` when it is not shown. */
export interface Reroll {
  readonly label: string
  readonly left: number
  readonly disabled: boolean
}

export type CardView =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed'; readonly message: string }
  | {
      readonly kind: 'empty'
      readonly dealLabel: string
      readonly disabled: boolean
      readonly notice: string | null
    }
  | {
      readonly kind: 'cards'
      readonly cards: readonly CardItem[]
      readonly reroll: Reroll | null
      readonly allDealt: boolean
      readonly notice: string | null
      /** An action could not reach the database: offer to read again. */
      readonly canRetry: boolean
    }

export interface CardItem {
  readonly card: Card
  readonly pickLabel: string
  readonly pickDisabled: boolean
}

/**
 * What the screen shows. The cards are always the rows read back from the
 * database, so a refresh, a second tab and a second device all agree.
 */
export function cardView(state: CardState): CardView {
  const { load, busy, notice } = state
  const message = notice === null ? null : REFUSAL_COPY[notice]

  if (load.kind === 'loading') {
    return { kind: 'loading' }
  }

  if (load.kind === 'failed') {
    return { kind: 'failed', message: COPY.loadFailed }
  }

  const cards = [...load.cards].sort((a, b) => a.order - b.order)
  const dealing = busy?.kind === 'deal'

  if (cards.length === 0) {
    return {
      kind: 'empty',
      dealLabel: dealing ? COPY.dealing : COPY.deal,
      disabled: busy !== null,
      notice: message,
    }
  }

  const anyPicked = cards.some((card) => card.picked)
  // A saved link locks the day's pick (rule 10); Phase 7 draws the link.
  const locked = cards.some((card) => card.link !== null)
  const left = Math.max(0, CARDS_PER_DAY - cards.length)

  return {
    kind: 'cards',
    cards: cards.map((card) => ({
      card,
      pickLabel: card.picked ? COPY.picked : anyPicked ? COPY.switchTo : COPY.pick,
      pickDisabled: busy !== null || locked,
    })),
    reroll:
      left === 0 || locked
        ? null
        : { label: dealing ? COPY.rerolling : COPY.reroll, left, disabled: busy !== null },
    allDealt: left === 0 && !locked,
    notice: message,
    canRetry: notice === 'unreachable',
  }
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

const WEB_LINK = /^https?:\/\/\S+$/i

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

import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * The daily card's database actions (spec 0014, Phase 6). Each function is
 * one call; the database decides every rule and these only report what it
 * said. Nothing here reads the device clock: the Lagos date comes from
 * `lagos_today()` (rule 12).
 */

/** One revealed card, as the card screen shows it. */
export interface Card {
  readonly id: number
  /** The Lagos date, `YYYY-MM-DD`, set by the database. */
  readonly date: string
  readonly order: number
  readonly picked: boolean
  readonly link: string | null
  readonly title: string
  readonly angle: string
}

/** One card on an earlier date, for History. The angle is never read. */
export interface PastCard {
  readonly date: string
  readonly order: number
  readonly picked: boolean
  readonly link: string | null
  readonly title: string
}

/**
 * Why the database refused, read from its `anansi:<reason>` message
 * (`supabase/README.md`). Anything else is `unreachable`: the network, an
 * outage, or a message this build does not know.
 */
export const CARD_REFUSALS = [
  'no_cards_left',
  'deck_empty',
  'no_such_card',
  'topic_used',
  'pick_locked',
  'window_closed',
  'not_a_member',
  'link_blank',
  'link_too_long',
  'link_not_web',
  'not_picked',
  'link_permanent',
] as const

/**
 * `refused` is an `anansi:` reason this build does not name (the trigger's
 * own, such as `card_fixed`); `unreachable` is everything else.
 */
export type CardRefusal = (typeof CARD_REFUSALS)[number] | 'refused' | 'unreachable'

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly refusal: CardRefusal }

/** Reads the reason out of a database error message, if it carries a known one. */
export function cardRefusalOf(message: unknown): CardRefusal {
  if (typeof message !== 'string') {
    return 'unreachable'
  }

  const reason = /anansi:([a-z_]+)/.exec(message)?.[1]

  if (reason === undefined) {
    return 'unreachable'
  }

  return CARD_REFUSALS.find((known) => known === reason) ?? 'refused'
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** PostgREST returns an embedded to-one row as an object (or, rarely, a list). */
function topicOf(value: unknown): Record<string, unknown> | null {
  const row = Array.isArray(value) ? value[0] : value

  return isRecord(row) ? row : null
}

function baseOf(value: unknown) {
  if (!isRecord(value)) {
    return null
  }

  const topic = topicOf(value['topics'])
  const { id, card_date: date, reveal_order: order, status, video_link: link } = value

  if (
    typeof id !== 'number' ||
    typeof date !== 'string' ||
    !DATE.test(date) ||
    typeof order !== 'number' ||
    (status !== 'offered' && status !== 'picked') ||
    (link !== null && typeof link !== 'string') ||
    topic === null ||
    typeof topic['title'] !== 'string'
  ) {
    return null
  }

  return { id, date, order, picked: status === 'picked', link, topic }
}

/** A card row with its topic, or `null` when the shape is not one this build knows. */
export function cardOf(value: unknown): Card | null {
  const base = baseOf(value)

  const angle = base?.topic['angle']

  if (base === null || typeof angle !== 'string') {
    return null
  }

  const { id, date, order, picked, link, topic } = base

  return { id, date, order, picked, link, title: topic['title'] as string, angle }
}

export function pastCardOf(value: unknown): PastCard | null {
  const base = baseOf(value)

  if (base === null) {
    return null
  }

  const { date, order, picked, link, topic } = base

  return { date, order, picked, link, title: topic['title'] as string }
}

async function run<T>(call: () => PromiseLike<{ data: unknown; error: { message: string } | null }>, read: (data: unknown) => T | null): Promise<Result<T>> {
  try {
    const { data, error } = await call()

    if (error !== null) {
      return { ok: false, refusal: cardRefusalOf(error.message) }
    }

    const value = read(data)

    return value === null ? { ok: false, refusal: 'unreachable' } : { ok: true, value }
  } catch {
    return { ok: false, refusal: 'unreachable' }
  }
}

const rows = <T>(read: (value: unknown) => T | null) => (data: unknown): T[] | null => {
  if (!Array.isArray(data)) {
    return null
  }

  // A row this build cannot read is dropped rather than drawn blank.
  return data.map(read).filter((row): row is T => row !== null)
}

/** Today's Lagos date, from Postgres (rule 12). */
export function lagosToday(client: SupabaseClient): Promise<Result<string>> {
  return run(
    () => client.rpc('lagos_today'),
    (data) => (typeof data === 'string' && DATE.test(data) ? data : null),
  )
}

/** The member's cards on one date, in dealt order. Reads only; never deals. */
export function cardsOn(client: SupabaseClient, date: string): Promise<Result<Card[]>> {
  return run(
    () =>
      client
        .from('daily_cards')
        .select('id, card_date, reveal_order, status, video_link, topics(title, angle)')
        .eq('card_date', date)
        .order('reveal_order', { ascending: true }),
    rows(cardOf),
  )
}

/** The member's cards before a date, newest date first, for History. */
export function cardsBefore(client: SupabaseClient, date: string): Promise<Result<PastCard[]>> {
  return run(
    () =>
      client
        .from('daily_cards')
        .select('id, card_date, reveal_order, status, video_link, topics(title)')
        .lt('card_date', date)
        .order('card_date', { ascending: false })
        .order('reveal_order', { ascending: true }),
    rows(pastCardOf),
  )
}

/** Deal today's next card: the first, or a re-roll (rules 5, 7, 8). Gives its id. */
export function dealCard(client: SupabaseClient): Promise<Result<number>> {
  return run(
    () => client.rpc('deal_card'),
    (data) => (isRecord(data) && typeof data['id'] === 'number' ? data['id'] : null),
  )
}

/** Pick one of the member's revealed cards, or switch to it (rules 6, 10, 11). */
export function pickCard(client: SupabaseClient, id: number): Promise<Result<true>> {
  return run(
    () => client.rpc('pick_card', { card_id: id }),
    (data) => (isRecord(data) ? true : null),
  )
}

/** Set or correct the link on a picked card (rules 9, 10, 11). Never removes one. */
export function setLink(client: SupabaseClient, id: number, link: string): Promise<Result<true>> {
  return run(
    () => client.rpc('set_link', { card_id: id, link }),
    (data) => (isRecord(data) ? true : null),
  )
}

/**
 * Yesterday's Lagos date while its cards can still be picked and linked
 * (00:00 to 12:00 noon, rule 11), else `null`. Asked of Postgres, never the
 * device clock.
 */
export function yesterdayOpen(client: SupabaseClient): Promise<Result<string | null>> {
  return run(
    () => client.rpc('yesterday_open'),
    // `null` is a real answer here ("closed"), so it is wrapped to survive run().
    (data) => (data === null ? { open: null } : typeof data === 'string' && DATE.test(data) ? { open: data } : null),
  ).then((result) => (result.ok ? { ok: true, value: result.value.open } : result))
}

/** The member's current and longest streak (spec 0014, AC-41 to AC-46). */
export interface Streaks {
  readonly current: number
  readonly longest: number
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

function streaksOf(data: unknown): Streaks | null {
  // One record; accepted inside an array too, in case it ever arrives as a set.
  const row = Array.isArray(data) ? (data[0] as unknown) : data

  if (!isRecord(row)) {
    return null
  }

  const current = row['current_streak']
  const longest = row['longest_streak']

  // The database keeps longest at or above current; anything else is not drawn.
  return isCount(current) && isCount(longest) && longest >= current ? { current, longest } : null
}

/**
 * The signed-in member's streaks, worked out by `my_streaks()` from their own
 * linked cards and the database's Lagos date. Reads only; nothing is stored.
 */
export function myStreaks(client: SupabaseClient): Promise<Result<Streaks>> {
  return run(() => client.rpc('my_streaks'), streaksOf)
}

import type { HistoryDay } from '@/app/card'

export type HistoryLoad =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'ready'; readonly days: readonly HistoryDay[] }

/**
 * History's contents (spec 0014, AC-30): the member's past dates, newest
 * first, each with the picked title and its link or "Not completed". Drawn
 * inside the sheet; owns no rules.
 */
export function HistoryList({ load, onRetry }: { readonly load: HistoryLoad; readonly onRetry: () => void }) {
  if (load.kind === 'loading') {
    return <p className="status-copy">Loading your days…</p>
  }

  if (load.kind === 'failed') {
    return (
      <div className="history__none">
        <p className="status-copy">Couldn&rsquo;t load your days.</p>
        <button className="ghost" type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }

  if (load.days.length === 0) {
    return <p className="status-copy">Your finished days will show up here.</p>
  }

  return (
    <ul className="history__rows">
      {load.days.map((day) => (
        <li className="history__row" key={day.date}>
          <span className="history__label">
            <time dateTime={day.date}>{day.label}</time>
          </span>
          <span className="history__story">{day.title ?? 'No card picked'}</span>
          {day.link === null ? (
            <span className="history__status">Not completed</span>
          ) : (
            <a className="history__link" href={day.link} target="_blank" rel="noopener noreferrer">
              Watch the video
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}

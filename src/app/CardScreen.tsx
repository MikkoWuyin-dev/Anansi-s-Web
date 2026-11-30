import { useEffect, useRef, useState } from 'react'

import { COPY, type CardItem, type CardView } from '@/app/card'

export interface CardScreenProps {
  readonly view: CardView
  /** The card this tab just dealt; its title takes focus once. */
  readonly dealtId: number | null
  readonly onDeal: () => void
  readonly onPick: (id: number) => void
  readonly onRetry: () => void
}

/**
 * The daily card screen as markup (spec 0014, AC-24 to AC-28). Every state
 * arrives as a view from `card.ts`, so each one renders the same in a test.
 */
export function CardScreen({ view, dealtId, onDeal, onPick, onRetry }: CardScreenProps) {
  const notice = view.kind === 'empty' || view.kind === 'cards' ? view.notice : null

  return (
    <div className="ritual">
      <div className="stage" aria-busy={view.kind === 'loading'}>
        {view.kind === 'loading' ? (
          <>
            <h1 className="hero">{COPY.hero}</h1>
            <p className="searching" aria-hidden="true">
              <span className="searching__strand" />
              <span className="searching__strand" />
              <span className="searching__strand" />
            </p>
          </>
        ) : null}

        {view.kind === 'failed' ? (
          <>
            <h1 className="hero">{COPY.hero}</h1>
            <p className="status-copy">{view.message}</p>
            <div className="actions">
              <button className="action" type="button" onClick={onRetry}>
                {COPY.retry}
              </button>
            </div>
          </>
        ) : null}

        {view.kind === 'empty' ? (
          <>
            <h1 className="hero">{COPY.hero}</h1>
            <div className="actions">
              <button className="action" type="button" disabled={view.disabled} onClick={onDeal}>
                {view.dealLabel}
              </button>
            </div>
          </>
        ) : null}

        {view.kind === 'cards' ? (
          <>
            <h1 className="cards__heading">Today&rsquo;s cards</h1>
            <ol className="cards">
              {view.cards.map((item) => (
                <li key={item.card.id} className="cards__item">
                  <DailyCard item={item} focus={item.card.id === dealtId} onPick={onPick} />
                </li>
              ))}
            </ol>

            {view.reroll === null ? null : (
              <div className="actions">
                <button className="ghost" type="button" disabled={view.reroll.disabled} onClick={onDeal}>
                  {view.reroll.label}
                  <span className="reroll__left">
                    {' '}
                    · {view.reroll.left} left
                  </span>
                </button>
              </div>
            )}

            {view.canRetry ? (
              <div className="actions">
                <button className="ghost" type="button" onClick={onRetry}>
                  {COPY.retry}
                </button>
              </div>
            ) : null}

            {view.allDealt ? <p className="status-copy">{COPY.allDealt}</p> : null}
            <p className="cards__returns">{COPY.returns}</p>
          </>
        ) : null}
      </div>

      {/* The one live region, always in the document, so a refusal is
          announced rather than inserted (ui-registry.md). */}
      <p className="status" role="status" aria-live="polite" aria-atomic="true">
        {notice ?? ''}
      </p>
    </div>
  )
}

function DailyCard({
  item,
  focus,
  onPick,
}: {
  readonly item: CardItem
  readonly focus: boolean
  readonly onPick: (id: number) => void
}) {
  const { card, pickLabel, pickDisabled } = item
  const [hint, setHint] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const titleId = `card-${card.id}-title`
  const angleId = `card-${card.id}-angle`

  // A card this tab just dealt is the reveal: focus lands on its title. A
  // reload that restores the cards is not a reveal and takes no focus.
  useEffect(() => {
    if (focus) {
      title.current?.focus()
    }
  }, [focus])

  return (
    <article className={card.picked ? 'card glass card--picked' : 'card glass'} aria-labelledby={titleId}>
      <h2 className="card__title" id={titleId} ref={title} tabIndex={-1}>
        {card.title}
      </h2>

      <div className="card__controls">
        <button
          className="chip"
          type="button"
          aria-expanded={hint}
          aria-controls={angleId}
          aria-describedby={titleId}
          onClick={() => setHint((open) => !open)}
        >
          {COPY.hint}
        </button>

        <button
          className="ghost card__pick"
          type="button"
          aria-pressed={card.picked}
          aria-describedby={titleId}
          disabled={pickDisabled}
          onClick={() => {
            if (!card.picked) {
              onPick(card.id)
            }
          }}
        >
          {pickLabel}
        </button>
      </div>

      <p className="card__angle" id={angleId} hidden={!hint}>
        {card.angle}
      </p>
    </article>
  )
}

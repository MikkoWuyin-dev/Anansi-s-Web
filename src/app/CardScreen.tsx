import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

import {
  cleanLink,
  COPY,
  foldedLine,
  linkProblem,
  REFUSAL_COPY,
  type CardItem,
  type CardView,
  type DayView,
  type LinkView,
  type StreakView,
} from '@/app/card'

export interface CardScreenProps {
  readonly view: CardView
  /** "Hey there, Peace!" (AC-63): the start-of-day hero; null keeps the question. */
  readonly greeting?: string | null
  /** The card this tab just dealt; its title takes focus once. */
  readonly dealtId: number | null
  readonly onDeal: () => void
  readonly onPick: (id: number) => void
  /** Resolves `true` when the database accepted the link. */
  readonly onSaveLink: (id: number, link: string) => Promise<boolean>
  readonly onRetry: () => void
}

/**
 * The streak line (AC-44, AC-45): quiet text, no colour or motion. The dots
 * are hidden from a screen reader, which hears one sentence instead.
 */
function StreakLine({ streak }: { readonly streak: StreakView }) {
  return (
    <div className="streak">
      <p className="streak__line">
        <span aria-hidden="true">{streak.line}</span>
        <span className="visually-hidden">{streak.spoken}</span>
      </p>
      {streak.note === null ? null : <p className="streak__note">{streak.note}</p>}
    </div>
  )
}

/**
 * The daily card screen as markup (spec 0014, AC-24 to AC-28, AC-34 to
 * AC-39 and AC-44 to AC-46). Every state arrives as a view from `card.ts`,
 * so each one renders the same in a test; only a link being typed lives
 * here.
 */
export function CardScreen({ view, greeting = null, dealtId, onDeal, onPick, onSaveLink, onRetry }: CardScreenProps) {
  const notice = view.kind === 'ready' ? view.notice : null
  const showHero = view.kind !== 'ready' || (view.yesterday === null && view.today.kind === 'empty')

  return (
    <div className="ritual">
      <div className="stage" aria-busy={view.kind === 'loading'}>
        {view.kind === 'ready' && view.streak !== null ? <StreakLine streak={view.streak} /> : null}

        {/* The start of the day greets by name (AC-63): the greeting takes the
            hero and the question drops beneath it. The deal button is still
            the next thing, so the welcome adds no tap. */}
        {showHero && greeting !== null ? (
          <>
            <h1 className="hero">{greeting}</h1>
            <p className="hero__sub">{COPY.hero}</p>
          </>
        ) : showHero ? (
          <h1 className="hero">{COPY.hero}</h1>
        ) : (
          <h1 className="visually-hidden">Your cards</h1>
        )}

        {view.kind === 'loading' ? (
          <p className="searching" aria-hidden="true">
            <span className="searching__strand" />
            <span className="searching__strand" />
            <span className="searching__strand" />
          </p>
        ) : null}

        {view.kind === 'failed' ? (
          <>
            <p className="status-copy">{view.message}</p>
            <div className="actions">
              <button className="action" type="button" onClick={onRetry}>
                {COPY.retry}
              </button>
            </div>
          </>
        ) : null}

        {view.kind === 'ready' && view.yesterday !== null ? (
          <Day day={view.yesterday} dealtId={dealtId} onPick={onPick} onSaveLink={onSaveLink}>
            {view.yesterday.done ? null : <p className="cards__returns">{COPY.yesterdayNote}</p>}
          </Day>
        ) : null}

        {view.kind === 'ready' && view.today.kind === 'empty' ? (
          <section className="day" aria-label="Today">
            {view.yesterday === null ? null : <h2 className="cards__heading">Today</h2>}
            <div className="actions">
              <button
                className={view.today.primary ? 'action' : 'ghost'}
                type="button"
                disabled={view.today.disabled}
                onClick={onDeal}
              >
                {view.today.dealLabel}
              </button>
            </div>
          </section>
        ) : null}

        {view.kind === 'ready' && view.today.kind === 'cards' ? (
          <Day day={view.today.day} dealtId={dealtId} onPick={onPick} onSaveLink={onSaveLink}>
            {view.today.reroll === null ? null : (
              <div className="actions">
                <button className="ghost" type="button" disabled={view.today.reroll.disabled} onClick={onDeal}>
                  {view.today.reroll.label}
                  <span className="reroll__left">
                    {' '}
                    · {view.today.reroll.left} left
                  </span>
                </button>
              </div>
            )}
            {view.today.allDealt ? <p className="status-copy">{COPY.allDealt}</p> : null}
            {view.today.day.done ? null : <p className="cards__returns">{COPY.returns}</p>}
          </Day>
        ) : null}

        {view.kind === 'ready' && view.canRetry ? (
          <div className="actions">
            <button className="ghost" type="button" onClick={onRetry}>
              {COPY.retry}
            </button>
          </div>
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

function Day({
  day,
  dealtId,
  onPick,
  onSaveLink,
  children,
}: {
  readonly day: DayView
  readonly dealtId: number | null
  readonly onPick: (id: number) => void
  readonly onSaveLink: (id: number, link: string) => Promise<boolean>
  readonly children?: ReactNode
}) {
  const headingId = `day-${day.which}`
  const othersId = `day-${day.which}-others`
  const [showOthers, setShowOthers] = useState(false)

  return (
    <section className="day" aria-labelledby={headingId}>
      <h2 className="cards__heading" id={headingId}>
        {day.which === 'yesterday' ? COPY.yesterdayHeading : COPY.todayHeading}
      </h2>
      <ol className="cards">
        {day.items.map((item) => (
          <li key={item.card.id} className="cards__item">
            <DailyCard
              item={item}
              which={day.which}
              focus={item.card.id === dealtId}
              onPick={onPick}
              onSaveLink={onSaveLink}
            />
          </li>
        ))}
      </ol>
      {day.folded.length === 0 ? null : (
        <div className="others">
          <div className="others__line">
            <p className="cards__returns">{foldedLine(day.folded.length)}</p>
            <button
              className="chip"
              type="button"
              aria-expanded={showOthers}
              aria-controls={othersId}
              onClick={() => setShowOthers((open) => !open)}
            >
              {showOthers ? COPY.hideOthers : COPY.showOthers}
            </button>
          </div>
          <ol className="cards" id={othersId} hidden={!showOthers}>
            {day.folded.map((item) => (
              <li key={item.card.id} className="cards__item">
                <DailyCard item={item} which={day.which} focus={false} onPick={onPick} onSaveLink={onSaveLink} />
              </li>
            ))}
          </ol>
        </div>
      )}
      {children}
    </section>
  )
}

function DailyCard({
  item,
  which,
  focus,
  onPick,
  onSaveLink,
}: {
  readonly item: CardItem
  readonly which: DayView['which']
  readonly focus: boolean
  readonly onPick: (id: number) => void
  readonly onSaveLink: (id: number, link: string) => Promise<boolean>
}) {
  const { card, pick, link } = item
  const [hint, setHint] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const pickButton = useRef<HTMLButtonElement>(null)
  // Set by this card's own pick tap. The button is disabled while the pick is
  // out, which drops focus to the page; once it is back, focus returns to it
  // (AC-56), so a keyboard user carries on from the card they chose.
  const pickedHere = useRef(false)
  const titleId = `card-${card.id}-title`
  const angleId = `card-${card.id}-angle`

  // A card this tab just dealt is the reveal: focus lands on its title. A
  // reload that restores the cards is not a reveal and takes no focus.
  useEffect(() => {
    if (focus) {
      title.current?.focus()
    }
  }, [focus])

  const pickDisabled = pick?.disabled ?? true

  useEffect(() => {
    if (pickedHere.current && !pickDisabled) {
      // Refused or not, the pick has come back; only a pick that held moves focus.
      pickedHere.current = false
      // Only when focus fell to the page: if the member moved on while the
      // pick was out (History, another control), leave focus where they put it.
      const dropped = document.activeElement === null || document.activeElement === document.body
      if (card.picked && dropped) {
        pickButton.current?.focus()
      }
    }
  }, [card.picked, pickDisabled])

  // A card the member set aside: the day is done and this one was not picked.
  const resting = pick === null && !card.picked
  const classes = ['card', 'glass', card.picked ? 'card--picked' : '', resting ? 'card--rest' : '']

  return (
    <article className={classes.filter(Boolean).join(' ')} aria-labelledby={titleId}>
      <h3 className="card__title" id={titleId} ref={title} tabIndex={-1}>
        {card.title}
      </h3>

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

        {pick === null ? null : (
          <button
            className="ghost card__pick"
            ref={pickButton}
            type="button"
            aria-pressed={card.picked}
            aria-describedby={titleId}
            disabled={pick.disabled}
            onClick={() => {
              if (!card.picked) {
                pickedHere.current = true
                onPick(card.id)
              }
            }}
          >
            {pick.label}
          </button>
        )}
      </div>

      <p className="card__angle" id={angleId} hidden={!hint}>
        {card.angle}
      </p>

      {link === null ? null : (
        <LinkBox cardId={card.id} titleId={titleId} which={which} link={link} onSave={onSaveLink} />
      )}
    </article>
  )
}

/** The picked card's link: the field, then the done state with Edit (AC-34 to AC-36). */
export function LinkBox({
  cardId,
  titleId,
  which,
  link,
  onSave,
}: {
  readonly cardId: number
  readonly titleId: string
  readonly which: DayView['which']
  readonly link: LinkView
  readonly onSave: (id: number, link: string) => Promise<boolean>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [problem, setProblem] = useState<ReturnType<typeof linkProblem>>(null)
  const [trimmed, setTrimmed] = useState(false)
  // Bumped after a save: focus goes to "Edit link" once the done state draws.
  const [saved, setSaved] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  const fieldId = `card-${cardId}-link`
  const errorId = `card-${cardId}-link-error`
  const noteId = `card-${cardId}-link-note`

  // Opening the editor puts the caret in the field; closing it returns focus
  // to "Edit link", so a keyboard user never lands at the top of the page.
  useEffect(() => {
    if (editing) {
      input.current?.focus()
    } else if (wasEditing.current) {
      editButton.current?.focus()
    }

    wasEditing.current = editing
  }, [editing])

  // After a first save the form is gone; focus lands on "Edit link" rather
  // than falling to the top of the page.
  useEffect(() => {
    if (saved > 0) {
      editButton.current?.focus()
    }
  }, [saved])

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()

    const clean = cleanLink(draft)

    // Share text that arrived without a paste event (a keyboard's clipboard
    // chip): show the cut link first; the next tap saves it (AC-35).
    if (clean !== draft.trim() && linkProblem(clean) === null) {
      setDraft(clean)
      setTrimmed(true)
      setProblem(null)
      input.current?.focus()
      return
    }

    const found = linkProblem(clean)
    setProblem(found)

    if (found !== null) {
      input.current?.focus()
      return
    }

    if (await onSave(cardId, clean)) {
      setEditing(false)
      setTrimmed(false)
      setSaved((count) => count + 1)
    }
  }

  if (link.saved !== null && !editing) {
    const saved = link.saved

    return (
      <div className="link-box link-box--done">
        <p className="link-box__done">{which === 'yesterday' ? COPY.doneYesterday : COPY.doneToday}</p>
        <div className="card__controls">
          <a className="history__link" href={saved} target="_blank" rel="noopener noreferrer">
            {COPY.watch}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <button
            className="chip"
            type="button"
            ref={editButton}
            aria-describedby={titleId}
            disabled={link.disabled}
            onClick={() => {
              setDraft(saved)
              setProblem(null)
              setTrimmed(false)
              setEditing(true)
            }}
          >
            {COPY.edit}
          </button>
        </div>
        <p className="cards__returns">{which === 'yesterday' ? COPY.editUntilYesterday : COPY.editUntilToday}</p>
      </div>
    )
  }

  const describedBy = [problem === null ? null : errorId, trimmed ? noteId : null].filter(Boolean).join(' ')

  return (
    <form className="link-box" noValidate onSubmit={(event) => void submit(event)}>
      <label className="field__label" htmlFor={fieldId}>
        {COPY.linkLabel}
      </label>
      <input
        className="field__input"
        id={fieldId}
        ref={input}
        type="url"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        placeholder={COPY.linkPlaceholder}
        value={draft}
        aria-invalid={problem !== null}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        onChange={(event) => {
          setDraft(event.target.value)
          setProblem(null)
          setTrimmed(false)
        }}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData('text')
          const clean = cleanLink(pasted)

          // Share text ("Check out my video! https://...") keeps only its link.
          if (clean !== pasted.trim()) {
            event.preventDefault()
            setDraft(clean)
            setTrimmed(true)
            setProblem(null)
          }
        }}
      />
      {problem === null ? null : (
        <p className="field__error" id={errorId}>
          {REFUSAL_COPY[problem]}
        </p>
      )}
      {trimmed ? (
        <p className="field__note" id={noteId}>
          {COPY.trimmed}
        </p>
      ) : null}
      <div className="actions">
        <button className={link.primary ? 'action' : 'ghost'} type="submit" disabled={link.disabled}>
          {link.saving ? COPY.saving : editing ? COPY.saveEdit : COPY.save}
        </button>
        {editing ? (
          <button className="ghost" type="button" onClick={() => setEditing(false)}>
            {COPY.cancel}
          </button>
        ) : null}
      </div>
    </form>
  )
}

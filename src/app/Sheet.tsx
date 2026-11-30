import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

export interface SheetProps {
  readonly id: string
  readonly open: boolean
  readonly title: string
  readonly headingRef: RefObject<HTMLHeadingElement | null>
  /** Gets focus back once the sheet has closed (the control that opened it). */
  readonly returnFocusRef: RefObject<HTMLElement | null>
  readonly onClose: () => void
  readonly children: ReactNode
}

/**
 * The reusable sheet (spec 0014, AC-31). A native modal `<dialog>`: the
 * browser keeps focus inside it, Escape closes it, and the page behind is
 * inert. CSS makes it slide up from the bottom on a phone and sit as a side
 * panel on a wide screen; with reduced motion it simply appears.
 *
 * Focus returns to `returnFocusRef` once it has closed, however it closed.
 */
export function Sheet({ id, open, title, headingRef, returnFocusRef, onClose, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const wasOpen = useRef(false)
  const headingId = `${id}-heading`

  useEffect(() => {
    const element = dialog.current

    if (element === null || typeof element.showModal !== 'function') {
      return
    }

    if (open && !element.open) {
      element.showModal()
      headingRef.current?.focus()
    } else if (!open && element.open) {
      element.close()
    }

    // Focus goes back only after close(): while the modal is open the page
    // behind is inert, and Safari does not focus a tapped button itself.
    if (!open && wasOpen.current) {
      returnFocusRef.current?.focus()
    }

    wasOpen.current = open
  }, [open, headingRef, returnFocusRef])

  return (
    <dialog
      id={id}
      ref={dialog}
      className="sheet glass"
      aria-labelledby={headingId}
      onClose={() => {
        if (open) {
          onClose()
        }
      }}
      onClick={(event) => {
        // A tap on the dimmed page outside the sheet lands on the dialog
        // itself, never on its content, which fills the box.
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="sheet__inner">
        <div className="sheet__head">
          <h2 className="sheet__title" id={headingId} ref={headingRef} tabIndex={-1}>
            {title}
          </h2>
          <button className="ghost sheet__close" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="sheet__body">{children}</div>
      </div>
    </dialog>
  )
}

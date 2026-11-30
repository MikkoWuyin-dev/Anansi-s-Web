import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { gateScreen } from '@/app/gate'
import { AccountBar, Gate, GateView } from '@/app/Gate'

const noop = (): void => undefined

describe('the gate view', () => {
  it('draws the sign-in screen with one yellow action and a live status line', () => {
    const html = renderToStaticMarkup(
      <GateView screen={gateScreen({ kind: 'signed-out', redirecting: false, failed: false })} onIntent={noop} />,
    )

    expect(html).toContain('<h1 class="hero" id="gate-title">')
    expect(html.match(/class="action"/g)).toHaveLength(1)
    expect(html).toContain('Continue with Google')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
  })

  it('draws a refusal with the yellow action first and sign-out as the quiet one', () => {
    const html = renderToStaticMarkup(
      <GateView
        screen={gateScreen({ kind: 'refused', refusal: 'not_invited', email: 'x@example.com' })}
        onIntent={noop}
      />,
    )

    expect(html.indexOf('class="action"')).toBeLessThan(html.indexOf('class="ghost"'))
    expect(html).toContain('x@example.com')
  })

  it('disables the button while Google opens', () => {
    const html = renderToStaticMarkup(
      <GateView screen={gateScreen({ kind: 'signed-out', redirecting: true, failed: false })} onIntent={noop} />,
    )

    expect(html).toContain('disabled=""')
  })

  it('never draws the app when the build has no Supabase settings', () => {
    const html = renderToStaticMarkup(
      <Gate client={null} problem="key-missing">
        {() => <p>the app</p>}
      </Gate>,
    )

    expect(html).not.toContain('the app')
    expect(html).toContain('set up')
    expect(html).toContain('VITE_SUPABASE_PUBLISHABLE_KEY')
  })
})

describe('the account line', () => {
  it('names the signed-in email and offers sign-out as a plain button', () => {
    const html = renderToStaticMarkup(
      <AccountBar
        member={{ user_id: 'u1', email: 'peace@example.com', display_name: 'Peace', niche: 'n' }}
        onSignOut={noop}
      />,
    )

    expect(html).toContain('peace@example.com')
    expect(html).toContain('type="button"')
    expect(html).toContain('Sign out')
    expect(html).not.toContain('class="action"')
  })
})

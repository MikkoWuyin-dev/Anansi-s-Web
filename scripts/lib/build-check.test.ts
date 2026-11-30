import { describe, expect, it } from 'vitest'

import { cspHash, directive, inlineScripts, overBudget, unhashedScripts, vercelCsp } from './build-check.ts'

describe('overBudget', () => {
  it('passes when every kind fits', () => {
    expect(overBudget([{ name: 'a.js', gzipBytes: 149_000 }, { name: 'a.css', gzipBytes: 60_000 }])).toEqual([])
  })

  it('adds up every file of a kind and names the one over', () => {
    const problems = overBudget([
      { name: 'a.js', gzipBytes: 100_000 },
      { name: 'b.js', gzipBytes: 60_000 },
      { name: 'a.css', gzipBytes: 1 },
    ])
    expect(problems).toEqual(['JS is 160.0 kB gzipped, over its 150 kB budget'])
  })

  it('catches the CSS budget too', () => {
    expect(overBudget([{ name: 'a.css', gzipBytes: 60_001 }])).toHaveLength(1)
  })
})

describe('inlineScripts', () => {
  it('returns inline scripts and skips ones loaded by src', () => {
    const html = '<script>one()</script><script type="module" crossorigin src="/a.js"></script><SCRIPT>two()</SCRIPT>'
    expect(inlineScripts(html)).toEqual(['one()', 'two()'])
  })
})

describe('the policy', () => {
  const page = '<html><script>\n  paint()\n</script></html>'
  const hash = cspHash('\n  paint()\n')
  const config = (csp: string) => ({
    headers: [{ source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: csp }] }],
  })

  it('hashes the script exactly as written, whitespace included', () => {
    expect(hash).toMatch(/^'sha256-[A-Za-z0-9+/]+=*'$/)
    expect(cspHash('paint()')).not.toBe(hash)
  })

  it('reads the policy sent with every path', () => {
    expect(vercelCsp(config("default-src 'self'"))).toBe("default-src 'self'")
    expect(vercelCsp({ headers: [{ source: '/api/(.*)', headers: [] }] })).toBeNull()
  })

  it('reads one directive', () => {
    expect(directive(`default-src 'self'; script-src 'self' ${hash}`, 'script-src')).toEqual(["'self'", hash])
    expect(directive("default-src 'self'", 'script-src')).toBeNull()
  })

  it('accepts a page whose inline script is hashed', () => {
    expect(unhashedScripts(page, `default-src 'self'; script-src 'self' ${hash}`)).toEqual([])
  })

  it('refuses a page whose script changed, and says the new hash', () => {
    const [problem] = unhashedScripts(page.replace('paint', 'repaint'), `script-src 'self' ${hash}`)
    expect(problem).toContain(cspHash('\n  repaint()\n'))
  })

  it('refuses when there is no policy at all', () => {
    expect(unhashedScripts(page, null)).toHaveLength(1)
  })
})

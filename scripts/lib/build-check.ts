/**
 * The rules behind `npm run build:check`, kept pure so they are tested
 * without a build (spec 0014, AC-58 and AC-59).
 */

import { createHash } from 'node:crypto'

/** The most each kind of built file may weigh, gzipped, in kB (1000 bytes). */
export const BUDGETS_KB = { js: 150, css: 60 } as const

export type BuiltFile = { readonly name: string; readonly gzipBytes: number }

/** One message per kind of file over its budget; empty when all fit. */
export const overBudget = (files: readonly BuiltFile[]): string[] => {
  const problems: string[] = []

  for (const kind of ['js', 'css'] as const) {
    const total = files
      .filter((file) => file.name.endsWith(`.${kind}`))
      .reduce((sum, file) => sum + file.gzipBytes, 0)
    const limit = BUDGETS_KB[kind] * 1000

    if (total > limit) {
      problems.push(
        `${kind.toUpperCase()} is ${(total / 1000).toFixed(1)} kB gzipped, over its ${BUDGETS_KB[kind]} kB budget`,
      )
    }
  }

  return problems
}

/** The body of every inline (no src) script in an HTML page, as written. */
export const inlineScripts = (html: string): string[] => {
  const bodies: string[] = []

  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attributes = match[1] ?? ''
    if (!/\bsrc\s*=/i.test(attributes)) {
      bodies.push(match[2] ?? '')
    }
  }

  return bodies
}

/** The CSP source that allows one inline script: 'sha256-…'. */
export const cspHash = (script: string): string =>
  `'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`

type VercelConfig = {
  readonly headers?: ReadonlyArray<{
    readonly source?: string
    readonly headers?: ReadonlyArray<{ readonly key?: string; readonly value?: string }>
  }>
}

/** The Content-Security-Policy that `vercel.json` sends with every path. */
export const vercelCsp = (config: VercelConfig): string | null => {
  for (const rule of config.headers ?? []) {
    if (rule.source !== '/(.*)') {
      continue
    }
    for (const header of rule.headers ?? []) {
      if (header.key?.toLowerCase() === 'content-security-policy') {
        return header.value ?? null
      }
    }
  }
  return null
}

/** The directive's sources, or null when the policy has no such directive. */
export const directive = (csp: string, name: string): string[] | null => {
  for (const part of csp.split(';')) {
    const [key, ...sources] = part.trim().split(/\s+/)
    if (key === name) {
      return sources
    }
  }
  return null
}

/** One message per inline script that the policy would block. */
export const unhashedScripts = (html: string, csp: string | null): string[] => {
  if (csp === null) {
    return ['vercel.json sends no Content-Security-Policy for every path']
  }

  const allowed = directive(csp, 'script-src') ?? directive(csp, 'default-src') ?? []

  return inlineScripts(html)
    .map(cspHash)
    .filter((hash) => !allowed.includes(hash))
    .map((hash) => `an inline script in index.html is not allowed by script-src; its hash is ${hash}`)
}

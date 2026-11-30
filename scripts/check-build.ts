/**
 * Checks the built app, after `npm run build`:
 *
 *   npm run build:check
 *
 * 1. Bundle budgets (spec 0014, AC-58): the gzipped JS and CSS in `dist/assets`
 *    stay under the lines in `lib/build-check.ts` (MCD §6). Sizes use Node's
 *    default gzip level, so they differ a little from the ones Vite prints.
 * 2. The security policy (AC-59): every inline script in `dist/index.html` is
 *    allowed by its hash in the Content-Security-Policy of `vercel.json`, so
 *    an edit to the pre-paint script can't silently break the live page.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

import { BUDGETS_KB, overBudget, unhashedScripts, vercelCsp, type BuiltFile } from './lib/build-check.ts'
import { ROOT } from './lib/root.ts'

const assets = join(ROOT, 'dist', 'assets')

if (!existsSync(assets)) {
  console.error('build:check: no dist/assets; run `npm run build` first')
  process.exit(1)
}

const files: BuiltFile[] = readdirSync(assets)
  .filter((name) => name.endsWith('.js') || name.endsWith('.css'))
  .map((name) => ({ name, gzipBytes: gzipSync(readFileSync(join(assets, name))).length }))

const html = readFileSync(join(ROOT, 'dist', 'index.html'), 'utf8')
const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'))

const problems = [...overBudget(files), ...unhashedScripts(html, vercelCsp(config))]

for (const kind of ['js', 'css'] as const) {
  const total = files.filter((file) => file.name.endsWith(`.${kind}`)).reduce((sum, file) => sum + file.gzipBytes, 0)
  console.log(`${kind.toUpperCase()}: ${(total / 1000).toFixed(1)} kB gzipped (budget ${BUDGETS_KB[kind]} kB)`)
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`build:check: ${problem}`)
  }
  process.exit(1)
}

console.log('build:check: within budget; every inline script is allowed by the policy')

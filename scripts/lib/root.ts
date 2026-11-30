import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The workspace root, resolved from this file so scripts run from anywhere. */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

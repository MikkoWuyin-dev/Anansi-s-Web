/**
 * The stored-value basics (spec 0002, trimmed in spec 0014 Phase 6).
 *
 * v2 keeps one browser value, the mode choice; the journey stores went with
 * the v1 picker. Every stored value still carries `version: 1`, and nothing
 * here throws: a value that cannot be read comes back as `null`.
 */

/** The schema version this build writes and accepts. */
export const STORE_VERSION = 1

/** A stored string as JSON, or `null` when it is missing or broken. */
export function parseJson(raw: string | null): unknown {
  if (raw === null) {
    return null
  }

  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

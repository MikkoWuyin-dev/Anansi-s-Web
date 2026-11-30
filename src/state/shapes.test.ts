import { describe, expect, it } from 'vitest'

import { parseJson, STORE_VERSION } from '@/state/shapes'

describe('parseJson', () => {
  it('returns null for a missing or broken value', () => {
    expect(parseJson(null)).toBeNull()
    expect(parseJson('{ not json')).toBeNull()
  })

  it('parses a real value', () => {
    expect(parseJson('{"a":1}')).toEqual({ a: 1 })
  })
})

describe('STORE_VERSION', () => {
  it('is the version every stored value carries', () => {
    expect(STORE_VERSION).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'

import { checkConfig, readConfig } from '@/data/supabase'

describe('the Supabase build settings', () => {
  it('reads the URL and the publishable key', () => {
    expect(
      readConfig({
        VITE_SUPABASE_URL: ' https://abc.supabase.co ',
        VITE_SUPABASE_PUBLISHABLE_KEY: ' sb_publishable_xyz ',
      }),
    ).toEqual({ url: 'https://abc.supabase.co', publishableKey: 'sb_publishable_xyz' })
  })

  it('gives nothing when either setting is missing or blank', () => {
    expect(readConfig({})).toBeNull()
    expect(readConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co' })).toBeNull()
    expect(readConfig({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_xyz' })).toBeNull()
    expect(
      readConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: '  ' }),
    ).toBeNull()
  })

  it('refuses an address that is not https', () => {
    expect(
      readConfig({
        VITE_SUPABASE_URL: 'http://abc.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_xyz',
      }),
    ).toBeNull()
  })

  it('refuses a secret key pasted in place of the publishable one (MCD D5)', () => {
    expect(
      readConfig({
        VITE_SUPABASE_URL: 'https://abc.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_xyz',
      }),
    ).toBeNull()
  })
})

describe('naming the failed check', () => {
  const url = 'https://abc.supabase.co'
  const key = 'sb_publishable_xyz'

  it('names each problem in order: address first, then key', () => {
    expect(checkConfig({})).toBe('url-missing')
    expect(checkConfig({ VITE_SUPABASE_URL: '  ', VITE_SUPABASE_PUBLISHABLE_KEY: key })).toBe('url-missing')
    expect(checkConfig({ VITE_SUPABASE_URL: 'abc.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: key })).toBe(
      'url-not-https',
    )
    expect(checkConfig({ VITE_SUPABASE_URL: url })).toBe('key-missing')
    expect(checkConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' })).toBe('key-secret')
  })

  it('passes good settings through', () => {
    expect(checkConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key })).toEqual({
      url,
      publishableKey: key,
    })
  })
})

import { describe, expect, it } from 'vitest'
import { normalizeUsername, usernameToInternalEmail } from './auth'

describe('BENCH username mapping', () => {
  it('normalizes whitespace and case', () => { expect(normalizeUsername(' ShReYa ')).toBe('shreya'); expect(normalizeUsername('SHREYA')).toBe('shreya') })
  it('creates the internal email without exposing it in UI', () => expect(usernameToInternalEmail(' Aarav ')).toBe('aarav@bench.local'))
  it('rejects unsupported username characters', () => expect(usernameToInternalEmail('aarav@example.com')).toBeNull())
})


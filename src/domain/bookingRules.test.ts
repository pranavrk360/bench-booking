import { describe, expect, it } from 'vitest'
import { overlaps, validateTimeRange } from './bookingRules'

describe('booking overlap rules', () => {
  it('rejects intersecting ranges', () => expect(overlaps('2026-08-06T10:00:00Z', '2026-08-06T12:00:00Z', '2026-08-06T11:00:00Z', '2026-08-06T13:00:00Z')).toBe(true))
  it('allows adjacent ranges', () => expect(overlaps('2026-08-06T10:00:00Z', '2026-08-06T12:00:00Z', '2026-08-06T12:00:00Z', '2026-08-06T13:00:00Z')).toBe(false))
  it('detects a booking that contains another booking', () => expect(overlaps('2026-08-06T09:00:00Z', '2026-08-06T14:00:00Z', '2026-08-06T10:00:00Z', '2026-08-06T12:00:00Z')).toBe(true))
  it('requires an end after start', () => expect(validateTimeRange('2026-08-06T12:00:00Z', '2026-08-06T11:00:00Z')).toMatch(/later/))
})

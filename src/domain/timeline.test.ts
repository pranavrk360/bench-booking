import { describe, expect, it } from 'vitest'
import type { Booking, Cluster } from './types'
import { calculateEndSlot, canExtendSelection, clusterAvailability, decreaseDuration, durationLabel, increaseDuration, isSlotElapsed, maximumAvailableDuration, slotToTime, timeToSlot } from './timeline'

const booking: Booking = { id: 'b', clusterId: 'app', personId: 'p', startAt: '2026-08-06T10:00:00', endAt: '2026-08-06T12:00:00', status: 'confirmed', createdAt: '2026-08-01T00:00:00' }
const cluster: Cluster = { id: 'app', name: 'APP', description: '', active: true, displayOrder: 0, accent: '#fff' }
describe('timeline utilities', () => {
  it('converts midnight and 23:30 slots', () => { expect(timeToSlot('00:00')).toBe(0); expect(timeToSlot('23:30')).toBe(47) })
  it('supports 24:00 as the end boundary', () => expect(slotToTime(48)).toBe('24:00'))
  it('calculates readable durations', () => { expect(durationLabel(15, 17)).toBe('1 hr'); expect(durationLabel(15, 18)).toBe('1 hr 30 min') })
  it('calculates cluster availability', () => { expect(clusterAvailability([cluster], [booking], '2026-08-06', 21, 22)[0].conflict?.id).toBe('b'); expect(clusterAvailability([cluster], [booking], '2026-08-06', 24, 25)[0].conflict).toBeUndefined() })
  it('adds and removes exactly one 30-minute slot', () => { expect(increaseDuration(2)).toBe(3); expect(decreaseDuration(2)).toBe(1); expect(decreaseDuration(1)).toBe(1) })
  it('calculates the end without passing midnight', () => { expect(calculateEndSlot(17, 3)).toBe(20); expect(calculateEndSlot(47, 3)).toBe(48) })
  it('stops duration at the next booking', () => { expect(maximumAvailableDuration([booking], 'app', '2026-08-06', 18)).toBe(2); expect(canExtendSelection([booking], 'app', '2026-08-06', 18, 2)).toBe(false) })
  it('rejects an occupied start slot', () => expect(maximumAvailableDuration([booking], 'app', '2026-08-06', 20)).toBe(0))
  it('identifies elapsed slots but allows future slots', () => { const now = new Date('2026-08-09T10:15:00'); expect(isSlotElapsed('2026-08-09', 20, now)).toBe(true); expect(isSlotElapsed('2026-08-09', 21, now)).toBe(false); expect(isSlotElapsed('2026-08-10', 0, now)).toBe(false) })
})

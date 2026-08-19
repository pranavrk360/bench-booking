import type { Booking, Cluster } from './types'
import { overlaps } from './bookingRules'

export const SLOT_COUNT = 48
export const MAX_BOOKING_DURATION_SLOTS = 6
export const slots = Array.from({ length: SLOT_COUNT }, (_, index) => index)
export const slotToTime = (slot: number) => slot === 48 ? '24:00' : `${String(Math.floor(slot / 2)).padStart(2, '0')}:${slot % 2 ? '30' : '00'}`
export const timeToSlot = (time: string) => { const [hours, minutes] = time.split(':').map(Number); return hours * 2 + minutes / 30 }
export const dateTimeToSlot = (iso: string) => { const date = new Date(iso); return date.getHours() * 2 + date.getMinutes() / 30 }
export const minutesBetweenSlots = (start: number, end: number) => (end - start) * 30
export const durationLabel = (start: number, end: number) => { const minutes = minutesBetweenSlots(start, end); const hours = Math.floor(minutes / 60); const rest = minutes % 60; return [hours && `${hours} hr`, rest && `${rest} min`].filter(Boolean).join(' ') || '0 min' }
export const calculateEndSlot = (start: number, durationSlots: number) => Math.min(start + Math.max(1, durationSlots), SLOT_COUNT)
export const increaseDuration = (durationSlots: number) => Math.min(MAX_BOOKING_DURATION_SLOTS, durationSlots + 1)
export const decreaseDuration = (durationSlots: number) => Math.max(1, durationSlots - 1)
export const localIsoFromSlot = (date: string, slot: number) => { const value = new Date(`${date}T00:00:00`); value.setMinutes(slot * 30); return value.toISOString() }
export const isSlotElapsed = (date: string, slot: number, now = new Date()) => new Date(localIsoFromSlot(date, slot)) < now
export const bookingsForDay = (bookings: Booking[], date: string) => bookings.filter((booking) => booking.status === 'confirmed' && localDateKey(booking.startAt) === date)
export const localDateKey = (iso: string) => { const date = new Date(iso); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
export const bookingSlotRange = (booking: Booking) => ({ start: dateTimeToSlot(booking.startAt), end: dateTimeToSlot(booking.endAt) || (localDateKey(booking.endAt) !== localDateKey(booking.startAt) ? 48 : 0) })
export const bookingAtSlot = (bookings: Booking[], clusterId: string, slot: number) => bookings.find((booking) => { const range = bookingSlotRange(booking); return booking.clusterId === clusterId && range.start <= slot && range.end > slot })
export const clusterConflict = (bookings: Booking[], clusterId: string, date: string, start: number, end: number) => bookingsForDay(bookings, date).find((booking) => booking.clusterId === clusterId && overlaps(localIsoFromSlot(date, start), localIsoFromSlot(date, end), booking.startAt, booking.endAt))
export const maximumAvailableDuration = (bookings: Booking[], clusterId: string, date: string, start: number) => {
  if (start >= SLOT_COUNT || clusterConflict(bookings, clusterId, date, start, start + 1)) return 0
  let end = start + 1
  while (end < SLOT_COUNT && !clusterConflict(bookings, clusterId, date, start, end + 1)) end += 1
  return Math.min(MAX_BOOKING_DURATION_SLOTS, Math.max(0, end - start))
}
export const canExtendSelection = (bookings: Booking[], clusterId: string, date: string, start: number, durationSlots: number) => {
  const proposedEnd = start + durationSlots + 1
  return durationSlots < MAX_BOOKING_DURATION_SLOTS && proposedEnd <= SLOT_COUNT && !clusterConflict(bookings, clusterId, date, start, proposedEnd)
}
export const clusterAvailability = (clusters: Cluster[], bookings: Booking[], date: string, start: number, end: number) => clusters.map((cluster) => ({ cluster, conflict: clusterConflict(bookings, cluster.id, date, start, end) }))

const personPalette = [
  { background: '#CDEBDD', foreground: '#174B35' }, { background: '#FFDCC8', foreground: '#6D2D15' },
  { background: '#D9E5FF', foreground: '#243F78' }, { background: '#E9DCFF', foreground: '#4B2D76' },
  { background: '#FFF0B8', foreground: '#5E4810' }, { background: '#F6D5E6', foreground: '#702C50' },
]
export const personColor = (id: string) => { let hash = 0; for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) | 0; return personPalette[Math.abs(hash) % personPalette.length] }

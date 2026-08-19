import type { Booking, CreateBookingInput } from './types'

export const overlaps = (startA: string, endA: string, startB: string, endB: string) =>
  new Date(startA) < new Date(endB) && new Date(endA) > new Date(startB)

export const findConflict = (input: CreateBookingInput, bookings: Booking[]) =>
  bookings.find((booking) => booking.status === 'confirmed' && booking.clusterId === input.clusterId && overlaps(input.startAt, input.endAt, booking.startAt, booking.endAt))

export const validateTimeRange = (startAt: string, endAt: string) =>
  new Date(endAt) > new Date(startAt) ? null : 'End time must be later than start time.'

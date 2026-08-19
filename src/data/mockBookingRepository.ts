import { findConflict } from '../domain/bookingRules'
import type { Booking, BookingConflict, CreateBookingInput } from '../domain/types'
import type { BookingRepository } from './bookingRepository'
import { mockBookings, mockClusters, mockPeople } from './mockData'

const STORAGE_KEY = 'bench-bookings-v2'
const delay = () => new Promise((resolve) => setTimeout(resolve, 180))
const load = (): Booking[] => { try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? JSON.parse(saved) as Booking[] : mockBookings } catch { return mockBookings } }
const save = (bookings: Booking[]) => localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings))

export class MockBookingRepository implements BookingRepository {
  async getPeople() { await delay(); return mockPeople.filter((person) => person.active) }
  async getClusters() { await delay(); return mockClusters.filter((cluster) => cluster.active) }
  async getBookings() { await delay(); return load() }
  async createBooking(input: CreateBookingInput) {
    await delay(); const bookings = load(); const conflict = findConflict(input, bookings)
    if (conflict) throw { code: 'BOOKING_CONFLICT', message: 'That slot was just taken. Choose another time and try again.' } satisfies BookingConflict
    const booking: Booking = { ...input, id: crypto.randomUUID(), status: 'confirmed', createdAt: new Date().toISOString() }
    save([...bookings, booking]); return booking
  }
  async cancelBooking(id: string) {
    await delay(); const bookings = load(); const booking = bookings.find((item) => item.id === id)
    if (!booking) throw new Error('Booking not found')
    const cancelled = { ...booking, status: 'cancelled' as const, cancelledAt: new Date().toISOString() }
    save(bookings.map((item) => item.id === id ? cancelled : item)); return cancelled
  }
  async updateBookingNote(id: string, note: string) {
    await delay(); const bookings = load(); const booking = bookings.find((item) => item.id === id)
    if (!booking) throw new Error('Booking not found')
    const updated = { ...booking, note: note.trim() || undefined }
    save(bookings.map((item) => item.id === id ? updated : item)); return updated
  }
}

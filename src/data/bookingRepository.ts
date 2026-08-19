import type { Booking, Cluster, CreateBookingInput, Person } from '../domain/types'

export interface BookingRepository {
  getPeople(): Promise<Person[]>
  getClusters(): Promise<Cluster[]>
  getBookings(): Promise<Booking[]>
  createBooking(input: CreateBookingInput): Promise<Booking>
  cancelBooking(id: string): Promise<Booking>
  updateBookingNote(id: string, note: string): Promise<Booking>
}

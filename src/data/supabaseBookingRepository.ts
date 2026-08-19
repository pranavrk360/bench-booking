import type { BookingRepository } from './bookingRepository'
import type { Booking, Cluster, CreateBookingInput, Person } from '../domain/types'
import { BackendUnavailableError, BookingConflictError, UnauthorizedError, ValidationError } from '../domain/errors'
import { supabase } from '../lib/supabase'

type PersonRow = { id: string; username: string; display_name: string; active: boolean; display_order: number }
type ClusterRow = { id: string; name: string; description: string | null; active: boolean; display_order: number }
type BookingRow = { id: string; cluster_id: string; person_id: string; start_at: string; end_at: string; status: 'confirmed' | 'cancelled'; created_at: string; cancelled_at: string | null; note: string | null }
type SupabaseFailure = { code?: string; message?: string }

const accents = ['#b8f3d4', '#ffd98c', '#b8dcff', '#d9c3ff', '#ffb9a9']
export const mapPerson = (row: PersonRow): Person => ({ id: row.id, username: row.username, name: row.display_name, active: row.active, displayOrder: row.display_order })
const mapCluster = (row: ClusterRow): Cluster => ({ id: row.id, name: row.name, description: row.description ?? '', active: row.active, displayOrder: row.display_order, accent: accents[row.display_order % accents.length] })
const mapBooking = (row: BookingRow): Booking => ({ id: row.id, clusterId: row.cluster_id, personId: row.person_id, startAt: row.start_at, endAt: row.end_at, status: row.status, createdAt: row.created_at, ...(row.cancelled_at ? { cancelledAt: row.cancelled_at } : {}), ...(row.note ? { note: row.note } : {}) })

const bookingError = (error: SupabaseFailure): Error => {
  if (error.code === '23P01' || error.message?.includes('bookings_no_cluster_overlap')) return new BookingConflictError()
  if (error.code === '42501' && error.message?.includes('booking owner')) return new UnauthorizedError('Only the person who booked this slot can edit its note.')
  if (error.code === '42501') return new UnauthorizedError()
  if (error.code === '22023' && error.message?.includes('Elapsed time')) return new ValidationError('This time has already passed. Choose a future slot.')
  if (error.code === '22023' && error.message?.includes('up to 3 hours')) return new ValidationError('A booking can be up to 3 hours. Create another booking if you need more time.')
  if (error.code === '22023' && error.message?.includes('500 characters')) return new ValidationError('Keep the booking note under 500 characters.')
  if (error.code === '22023') return new ValidationError('That booking selection is no longer valid. Please review it and try again.')
  return new BackendUnavailableError()
}

export class SupabaseBookingRepository implements BookingRepository {
  async getPeople() { const { data, error } = await supabase.from('people').select('id,username,display_name,active,display_order').order('display_order'); if (error) throw new BackendUnavailableError(); return (data as PersonRow[]).map(mapPerson) }
  async getClusters() { const { data, error } = await supabase.from('clusters').select('id,name,description,active,display_order').order('display_order'); if (error) throw new BackendUnavailableError(); return (data as ClusterRow[]).map(mapCluster) }
  async getBookings() { const { data, error } = await supabase.from('bookings').select('id,cluster_id,person_id,start_at,end_at,status,created_at,cancelled_at,note').order('start_at'); if (error) throw new BackendUnavailableError(); return (data as BookingRow[]).map(mapBooking) }
  async createBooking(input: CreateBookingInput) { const { data, error } = await supabase.rpc('create_booking', { p_cluster_id: input.clusterId, p_start_at: input.startAt, p_end_at: input.endAt, p_note: input.note?.trim() || null }); if (error) throw bookingError(error); return mapBooking(data as BookingRow) }
  async cancelBooking(id: string) { const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: id }); if (error) throw bookingError(error); return mapBooking(data as BookingRow) }
  async updateBookingNote(id: string, note: string) { const { data, error } = await supabase.rpc('update_booking_note', { p_booking_id: id, p_note: note.trim() || null }); if (error) throw bookingError(error); return mapBooking(data as BookingRow) }
}

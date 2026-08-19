export type Person = { id: string; username: string; name: string; active: boolean; displayOrder: number }
export type Cluster = { id: string; name: string; description: string; active: boolean; displayOrder: number; accent: string }
export type BookingStatus = 'confirmed' | 'cancelled'
export type Booking = { id: string; clusterId: string; personId: string; startAt: string; endAt: string; status: BookingStatus; createdAt: string; cancelledAt?: string; note?: string }
export type CreateBookingInput = Omit<Booking, 'id' | 'status' | 'createdAt'>
export type BookingConflict = { code: 'BOOKING_CONFLICT'; message: string }

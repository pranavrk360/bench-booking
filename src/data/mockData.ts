import type { Booking, Cluster, Person } from '../domain/types'

export const mockPeople: Person[] = ['Aarav', 'Maya', 'Shreya', 'Dev', 'Leena', 'Kabir'].map((name, index) => ({ id: `person-${index + 1}`, username: name.toLowerCase(), name, active: true, displayOrder: index }))
export const mockClusters: Cluster[] = [
  ['APP', 'Application integration and validation', '#b8f3d4'],
  ['DIAG', 'Diagnostics and fault tracing', '#ffd98c'],
  ['COMM', 'Communication stack testing', '#b8dcff'],
  ['HMI', 'Human-machine interface validation', '#d9c3ff'],
  ['OPEN HARDWARE', 'Flexible bench for shared experiments', '#ffb9a9'],
].map(([name, description, accent], index) => ({ id: `cluster-${index + 1}`, name, description, accent, active: true, displayOrder: index }))

const dayAt = (dayOffset: number, hour: number, minute = 0) => { const date = new Date(); date.setDate(date.getDate() + dayOffset); date.setHours(hour, minute, 0, 0); return date.toISOString() }
export const mockBookings: Booking[] = [
  { id: 'booking-1', clusterId: 'cluster-1', personId: 'person-1', startAt: dayAt(0, 9), endAt: dayAt(0, 11, 30), status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'booking-2', clusterId: 'cluster-1', personId: 'person-3', startAt: dayAt(0, 13), endAt: dayAt(0, 15), status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'booking-3', clusterId: 'cluster-2', personId: 'person-2', startAt: dayAt(0, 10), endAt: dayAt(0, 12), status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'booking-4', clusterId: 'cluster-4', personId: 'person-4', startAt: dayAt(0, 14), endAt: dayAt(0, 17, 30), status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'booking-5', clusterId: 'cluster-1', personId: 'person-5', startAt: dayAt(1, 8, 30), endAt: dayAt(1, 10), status: 'confirmed', createdAt: new Date().toISOString() },
  { id: 'booking-6', clusterId: 'cluster-3', personId: 'person-6', startAt: dayAt(1, 11), endAt: dayAt(1, 14), status: 'confirmed', createdAt: new Date().toISOString() },
]

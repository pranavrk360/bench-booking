import { format } from 'date-fns'
import { Trash2 } from 'lucide-react'
import type { Booking, Cluster } from '../domain/types'
import { Button } from './ui/Button'

export function MyBookings({ bookings, clusters, onCancel }: { bookings: Booking[]; clusters: Cluster[]; onCancel: (id: string) => void }) {
  return <section><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[.2em] text-black/40">Personal</p><h2 className="mt-1 font-display text-2xl font-black">My bookings</h2></div><div className="space-y-3">{bookings.length === 0 && <div className="rounded-[2rem] border border-dashed border-black/15 p-8 text-center text-sm text-black/45">Your upcoming bookings will appear here.</div>}{bookings.map((booking) => <div key={booking.id} className="flex items-center justify-between rounded-2xl border border-black/[.07] bg-white p-4"><div><p className="font-bold">{clusters.find((cluster) => cluster.id === booking.clusterId)?.name}</p><p className="text-sm text-black/45">{format(new Date(booking.startAt), 'EEE, d MMM · h:mm a')}–{format(new Date(booking.endAt), 'h:mm a')}</p></div><Button variant="danger" className="h-10 min-h-10 w-10 px-0" onClick={() => onCancel(booking.id)} aria-label="Cancel booking"><Trash2 size={16}/></Button></div>)}</div></section>
}

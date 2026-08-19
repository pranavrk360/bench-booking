import { ArrowUpRight, Clock3 } from 'lucide-react'
import { format } from 'date-fns'
import type { Booking, Cluster, Person } from '../domain/types'
import { Button } from './ui/Button'

export function ClusterCard({ cluster, current, next, people, onBook }: { cluster: Cluster; current?: Booking; next?: Booking; people: Person[]; onBook: () => void }) {
  const owner = people.find((person) => person.id === current?.personId)
  return <article className="group relative flex min-h-64 flex-col overflow-hidden rounded-[2rem] border border-black/[.07] bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1">
    <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-50 blur-2xl" style={{ backgroundColor: cluster.accent }}/>
    <div className="relative flex items-start justify-between"><div><span className="mb-4 inline-flex items-center gap-2 rounded-full bg-black/[.04] px-3 py-1.5 text-xs font-bold uppercase tracking-widest"><i className={`h-2 w-2 rounded-full ${current ? 'bg-coral' : 'bg-emerald-500'}`}/>{current ? 'In use' : 'Available'}</span><h2 className="font-display text-3xl font-black tracking-tight">{cluster.name}</h2><p className="mt-1 text-sm text-black/50">{cluster.description}</p></div><ArrowUpRight className="text-black/25 transition group-hover:text-black"/></div>
    <div className="relative mt-auto pt-7">{current ? <div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-bold text-white">{owner?.name.slice(0, 1)}</div><div><p className="text-xs text-black/45">Booked by</p><p className="font-bold">{owner?.name} · until {format(new Date(current.endAt), 'h:mm a')}</p></div></div> : <div className="mb-4 flex items-center gap-2 text-sm text-black/55"><Clock3 size={16}/>{next ? `Next booking at ${format(new Date(next.startAt), 'h:mm a')}` : 'Free for the rest of today'}</div>}<Button onClick={onBook} className="w-full">Book this cluster</Button></div>
  </article>
}

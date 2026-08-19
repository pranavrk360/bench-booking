import { format } from 'date-fns'
import type { Cluster } from '../domain/types'
import { getBookableDates } from '../domain/dateWindow'
import { cn } from './ui/cn'

export function ClusterSelector({ clusters, selected, onChange }: { clusters: Cluster[]; selected: string; onChange: (id: string) => void }) {
  return <div className="no-scrollbar -m-1 flex snap-x gap-2 overflow-x-auto p-1" aria-label="Select cluster">{clusters.map((cluster) => <button key={cluster.id} onClick={() => onChange(cluster.id)} className={cn('min-h-11 shrink-0 snap-start rounded-full border px-5 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1', selected === cluster.id ? 'border-ink bg-ink text-white shadow-lg' : 'border-black/10 bg-white hover:border-black/25')}>{cluster.name}</button>)}</div>
}
export function DateSelector({ selected, onChange, compact = false }: { selected: string; onChange: (date: string) => void; compact?: boolean }) {
  const futureDates = getBookableDates()
  return <div className="no-scrollbar -m-1 flex snap-x gap-2 overflow-x-auto p-1" aria-label="Select date">{futureDates.map((date, index) => { const key = format(date, 'yyyy-MM-dd'); const label = index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : index === 2 ? 'Day after' : format(date, 'EEE'); return <button type="button" key={key} onClick={() => onChange(key)} className={cn('min-h-14 min-w-[4.75rem] shrink-0 snap-start rounded-2xl border px-3 text-center transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1', selected === key ? 'border-emerald-800 bg-mint text-ink shadow-sm' : 'border-black/10 bg-white hover:border-black/25', compact && 'min-h-12 min-w-[4.5rem]')}><span className="block text-[10px] font-bold uppercase tracking-wide">{label}</span><span className="mt-0.5 block text-sm font-black">{format(date, 'd MMM')}</span></button> })}</div>
}

import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { cn } from './cn'

export function Toast({ message, tone = 'success', onDismiss }: { message: string; tone?: 'success' | 'error'; onDismiss: () => void }) {
  return <div role={tone === 'error' ? 'alert' : 'status'} aria-live={tone === 'error' ? 'assertive' : 'polite'} className={cn('toast-enter fixed left-1/2 top-4 z-[90] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-2xl', tone === 'error' ? 'bg-red-700' : 'bg-emerald-800')}>{tone === 'error' ? <AlertCircle size={18} className="shrink-0"/> : <CheckCircle2 size={18} className="shrink-0"/>}<span>{message}</span><button onClick={onDismiss} className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white" aria-label="Dismiss notification"><X size={14}/></button></div>
}

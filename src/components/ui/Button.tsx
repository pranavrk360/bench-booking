import type { ButtonHTMLAttributes } from 'react'
import { cn } from './cn'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }
export function Button({ className, variant = 'primary', ...props }: Props) {
  const styles = { primary: 'bg-ink text-white hover:bg-emerald-950', secondary: 'bg-white text-ink border border-black/10 hover:bg-black/5', ghost: 'text-ink hover:bg-black/5', danger: 'bg-red-50 text-red-700 hover:bg-red-100' }
  return <button className={cn('inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50', styles[variant], className)} {...props} />
}

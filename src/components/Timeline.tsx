import { useEffect, useRef } from 'react'
import { Clock3, NotebookPen } from 'lucide-react'
import type { Booking, Cluster, Person } from '../domain/types'
import {
  bookingSlotRange,
  dateTimeToSlot,
  isSlotElapsed,
  localDateKey,
  personColor,
  SLOT_COUNT,
  slots,
  slotToTime,
} from '../domain/timeline'
import { cn } from './ui/cn'

type Props = {
  cluster: Cluster
  date: string
  bookings: Booking[]
  people: Person[]
  onEmptySlot: (slot: number) => void
  onBooking: (booking: Booking) => void
}

export function Timeline({ cluster, date, bookings, people, onEmptySlot, onBooking }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const today = localDateKey(new Date().toISOString())
  const isToday = date === today
  const dayBookings = bookings.filter(
    (booking) =>
      booking.status === 'confirmed' &&
      booking.clusterId === cluster.id &&
      localDateKey(booking.startAt) === date,
  )
  const nowSlot = dateTimeToSlot(new Date().toISOString())

  const scrollToNow = () => {
    const container = scrollRef.current
    if (container) {
      container.scrollTo({
        left: Math.max(0, nowSlot * 72 - container.clientWidth / 3),
        behavior: 'smooth',
      })
    }
  }

  useEffect(() => {
    const container = scrollRef.current
    if (isToday && container) {
      window.setTimeout(
        () =>
          container.scrollTo({
            left: Math.max(0, nowSlot * 72 - container.clientWidth / 3),
            behavior: 'smooth',
          }),
        80,
      )
    } else {
      container?.scrollTo({ left: 0 })
    }
  }, [date, cluster.id, isToday, nowSlot])

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-black/[.08] bg-white shadow-card">
      <header className="flex items-center justify-between border-b border-black/[.07] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <h2 className="font-display text-lg font-extrabold">Live schedule · {cluster.name}</h2>
          </div>
          <p className="mt-1 text-xs text-black/45">Swipe or scroll through the full 24-hour day</p>
        </div>
        {isToday && (
          <button onClick={scrollToNow} className="flex min-h-10 items-center gap-2 rounded-full border border-black/10 px-4 text-xs font-bold hover:bg-black/[.04]">
            <Clock3 size={15} />Now
          </button>
        )}
      </header>

      <div ref={scrollRef} className="timeline-scroll overflow-x-auto overscroll-x-contain scroll-smooth">
        <div className="relative min-w-[3456px] px-4 pb-5 pt-4">
          <div className="grid grid-cols-48">
            {slots.map((slot) => (
              <div key={slot} className={cn('h-8 snap-start border-l text-xs', slot % 2 === 0 ? 'border-black/20 font-bold text-black/60' : 'border-black/[.06] text-black/25')}>
                <span className="pl-2">{slot % 2 === 0 ? slotToTime(slot) : '·'}</span>
              </div>
            ))}
          </div>

          <div className="relative mt-1 grid h-28 grid-cols-48 overflow-hidden rounded-2xl border border-black/[.08] bg-[#faf9f5]">
            {slots.map((slot) => {
              const occupied = dayBookings.some((booking) => {
                const range = bookingSlotRange(booking)
                return range.start <= slot && range.end > slot
              })
              const elapsed = isSlotElapsed(date, slot)
              return (
                <button
                  key={slot}
                  disabled={occupied || elapsed}
                  onClick={() => onEmptySlot(slot)}
                  aria-label={`${slotToTime(slot)} ${elapsed ? 'elapsed' : occupied ? 'booked' : 'available'}`}
                  className={cn('border-l border-black/[.06] focus:z-20 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600', !occupied && !elapsed && 'hover:bg-mint/50', elapsed && 'bg-black/[.045]')}
                />
              )
            })}

            {dayBookings.map((booking) => {
              const range = bookingSlotRange(booking)
              const person = people.find((item) => item.id === booking.personId)
              const color = personColor(booking.personId)
              return (
                <button
                  key={booking.id}
                  onClick={() => onBooking(booking)}
                  aria-label={`${person?.name ?? 'Booked'}, ${slotToTime(range.start)} to ${slotToTime(range.end)}${booking.note ? ', booking has a note' : ''}`}
                  className="absolute top-5 z-10 flex h-16 items-center overflow-hidden rounded-xl border-2 px-4 text-left shadow-sm transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
                  style={{
                    left: `${(range.start / SLOT_COUNT) * 100}%`,
                    width: `${((range.end - range.start) / SLOT_COUNT) * 100}%`,
                    backgroundColor: color.background,
                    color: color.foreground,
                    borderColor: color.foreground,
                  }}
                >
                  <span className="min-w-0 truncate">
                    <strong className="flex items-center gap-1.5 truncate text-sm">
                      {person?.name ?? 'Booked'}
                      {booking.note && <NotebookPen size={13} aria-label="Booking has a note" />}
                    </strong>
                    {range.end - range.start >= 3 && (
                      <small className="whitespace-nowrap font-semibold opacity-75">
                        {slotToTime(range.start)}–{slotToTime(range.end)}
                      </small>
                    )}
                  </span>
                </button>
              )
            })}

            {isToday && (
              <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-coral" style={{ left: `${(nowSlot / SLOT_COUNT) * 100}%` }}>
                <span className="absolute -top-0.5 -translate-x-1/2 rounded bg-coral px-1.5 py-0.5 text-[9px] font-black text-ink">NOW</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center gap-5 text-xs text-black/45">
            <span>Tap an empty time to book</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-black/10" />Reserved or elapsed</span>
          </div>
        </div>
      </div>
    </section>
  )
}

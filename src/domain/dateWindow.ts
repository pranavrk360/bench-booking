import { addDays } from 'date-fns'

export const BENCH_TIME_ZONE = 'Asia/Kolkata'

export const getBenchToday = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: BENCH_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return new Date(Number(value.year), Number(value.month) - 1, Number(value.day), 12)
}

export const getBookableDates = (today = getBenchToday()) => Array.from({ length: today.getDay() === 5 ? 6 : 4 }, (_, index) => addDays(today, index))

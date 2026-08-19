import { describe, expect, it } from 'vitest'
import { getBookableDates } from './dateWindow'

const weekdays = (date: Date) => getBookableDates(date).map((value) => value.getDay())
describe('BENCH booking date window', () => {
  it('shows six calendar dates from Friday through Wednesday', () => expect(weekdays(new Date(2026, 7, 14))).toEqual([5, 6, 0, 1, 2, 3]))
  it('shows four dates from Monday', () => expect(weekdays(new Date(2026, 7, 10))).toEqual([1, 2, 3, 4]))
  it('keeps weekends bookable on Saturday and Sunday', () => { expect(weekdays(new Date(2026, 7, 15))).toEqual([6, 0, 1, 2]); expect(weekdays(new Date(2026, 7, 16))).toEqual([0, 1, 2, 3]) })
})

import { changeBetween, directionOf, formatPercent, formatPointTime, formatPrice, formatSignedPrice } from './format'

describe('format', () => {
  it('formats prices with thousands separators', () => {
    expect(formatPrice(1234.5)).toBe('$1,234.50')
  })

  it('calculates change in money and percent', () => {
    expect(changeBetween(100, 110)).toEqual({ amount: 10, percent: 10 })
    expect(changeBetween(0, 5).percent).toBe(0)
  })

  it('treats tiny moves as flat', () => {
    expect(directionOf(0.001)).toBe('flat')
    expect(directionOf(1)).toBe('up')
    expect(directionOf(-1)).toBe('down')
  })

  it('signs percents and amounts', () => {
    expect(formatPercent(1.234)).toBe('+1.23%')
    expect(formatPercent(-2)).toBe('−2.00%')
    expect(formatPercent(0.001)).toBe('0.00%')
    expect(formatSignedPrice(-3.5, -2)).toBe('−$3.50')
    expect(formatSignedPrice(3.5, 2)).toBe('+$3.50')
  })

  it('formats point times with detail matched to the period', () => {
    const time = new Date(2026, 11, 7, 14, 30).getTime() // Mon
    expect(formatPointTime(time, '1D')).toBe('2:30 PM')
    expect(formatPointTime(time, '1W')).toBe('Mon 2:30 PM')
    expect(formatPointTime(time, '1M')).toBe('Dec 7')
    expect(formatPointTime(time, '1Y')).toBe('Dec 7, 2026')
    expect(formatPointTime(time, '5Y')).toBe('Dec 2026')
  })
})

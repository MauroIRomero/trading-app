import { generateHistory, initialStocks, isPeriod, tick } from './market'

describe('tick', () => {
  it('moves each price by at most 0.5% and keeps symbols', () => {
    const next = tick(initialStocks, () => 1) // max upward step
    next.forEach((s, i) => {
      expect(s.symbol).toBe(initialStocks[i].symbol)
      expect(s.price).toBeCloseTo(initialStocks[i].price * 1.005, 1)
    })
  })

  it('does not mutate the input', () => {
    const before = initialStocks[0].price
    tick(initialStocks)
    expect(initialStocks[0].price).toBe(before)
  })
})

describe('generateHistory', () => {
  const stock = initialStocks[0]

  it('ends at the current price', () => {
    const history = generateHistory(stock, '1W')
    expect(history.at(-1)?.price).toBe(stock.price)
  })

  it('is deterministic and ordered by time', () => {
    const a = generateHistory(stock, '1Y', 1000)
    expect(generateHistory(stock, '1Y', 1000)).toEqual(a)
    expect(a.every((p, i) => i === 0 || p.time > a[i - 1].time)).toBe(true)
  })
})

describe('isPeriod', () => {
  it('accepts known periods only', () => {
    expect(isPeriod('1D')).toBe(true)
    expect(isPeriod('2D')).toBe(false)
  })
})

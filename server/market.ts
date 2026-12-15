import type { HistoryPoint, Period, Stock } from '../src/types'

export const initialStocks: Stock[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 189.3, previousClose: 189.3 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: 415.1, previousClose: 415.1 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 172.6, previousClose: 172.6 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 181.4, previousClose: 181.4 },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 248.9, previousClose: 248.9 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 121.8, previousClose: 121.8 },
  { symbol: 'META', name: 'Meta Platforms', price: 502.2, previousClose: 502.2 },
  { symbol: 'NFLX', name: 'Netflix Inc.', price: 640.5, previousClose: 640.5 },
]

const round = (n: number) => Math.round(n * 100) / 100

/** Moves every price by a small random step (±0.5%). */
export function tick(stocks: Stock[], random = Math.random): Stock[] {
  return stocks.map((s) => ({
    ...s,
    price: round(Math.max(1, s.price * (1 + (random() - 0.5) * 0.01))),
  }))
}

const DAY = 24 * 60 * 60 * 1000

// How many points to draw and how far apart they are.
const PERIOD_CONFIG: Record<Period, { points: number; step: number }> = {
  '1D': { points: 48, step: DAY / 48 },
  '1W': { points: 56, step: (7 * DAY) / 56 },
  '1M': { points: 30, step: DAY },
  '1Y': { points: 52, step: (365 * DAY) / 52 },
  '5Y': { points: 60, step: (5 * 365 * DAY) / 60 },
}

export function isPeriod(value: string): value is Period {
  return value in PERIOD_CONFIG
}

// Small seeded generator so the same symbol+period always draws the same chart.
function seededRandom(seed: string) {
  let h = 1779033703
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

/** Fake history: a random walk that ends at the stock's current price. */
export function generateHistory(stock: Stock, period: Period, now = Date.now()): HistoryPoint[] {
  const { points, step } = PERIOD_CONFIG[period]
  const random = seededRandom(stock.symbol + period)
  const volatility = period === '1D' ? 0.004 : period === '5Y' ? 0.05 : 0.02

  const history: HistoryPoint[] = []
  let price = stock.price
  for (let i = 0; i < points; i++) {
    history.unshift({ time: now - i * step, price: round(price) })
    price = Math.max(1, price * (1 + (random() - 0.5) * 2 * volatility))
  }
  return history
}

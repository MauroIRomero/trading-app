import { formatPrice } from '../format'
import type { HistoryPoint } from '../types'

const WIDTH = 100
const HEIGHT = 40

export function PriceChart({ points }: { points: HistoryPoint[] }) {
  if (points.length < 2) return null

  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const range = max - min || 1
  const yOf = (price: number) => (HEIGHT - ((price - min) / range) * HEIGHT).toFixed(2)

  const coords = points.map((p, i) => `${((i / (points.length - 1)) * WIDTH).toFixed(2)},${yOf(p.price)}`)
  const rising = prices[prices.length - 1] >= prices[0]
  const startY = yOf(prices[0])

  return (
    <figure className={`chart ${rising ? 'chart--up' : 'chart--down'}`}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Price history chart"
      >
        <polygon points={`0,${HEIGHT} ${coords.join(' ')} ${WIDTH},${HEIGHT}`} className="chart__area" />
        {/* Dashed line at the starting price: above it you're up, below it you're down. */}
        <line x1="0" x2={WIDTH} y1={startY} y2={startY} className="chart__start" vectorEffect="non-scaling-stroke" />
        <polyline points={coords.join(' ')} className="chart__line" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        <span>Low {formatPrice(min)}</span>
        <span>High {formatPrice(max)}</span>
      </figcaption>
    </figure>
  )
}

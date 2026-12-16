import { useEffect, useState } from 'react'
import { fetchHistory } from '../api/history'
import { changeBetween, directionOf, formatPercent, formatPrice, formatSignedPrice } from '../format'
import { PERIODS, type HistoryPoint, type Period, type Stock } from '../types'
import { PriceChart } from './PriceChart'
import { StarButton } from './StarButton'

const PERIOD_LABEL: Record<Period, string> = {
  '1D': 'today',
  '1W': 'past week',
  '1M': 'past month',
  '1Y': 'past year',
  '5Y': 'past 5 years',
}

interface Props {
  stock: Stock
  watched: boolean
  onToggleWatch: (symbol: string) => void
  onBack: () => void
}

export function StockDetail({ stock, watched, onToggleWatch, onBack }: Props) {
  const [period, setPeriod] = useState<Period>('1D')
  const [points, setPoints] = useState<HistoryPoint[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // Reload the chart when the period (or stock) changes — not on every live price tick.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchHistory(stock.symbol, period)
      .then((data) => !cancelled && setPoints(data))
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [stock.symbol, period])

  const ready = !loading && !error && points.length > 1
  const { amount, percent } = changeBetween(points[0]?.price ?? stock.price, stock.price)

  return (
    <section>
      <button type="button" className="back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to stocks
      </button>

      <header className="detail__header">
        <div>
          <h2>{stock.symbol}</h2>
          <span className="muted">{stock.name}</span>
        </div>
        <StarButton active={watched} symbol={stock.symbol} onToggle={() => onToggleWatch(stock.symbol)} />
      </header>

      <p className="detail__price" aria-label="Current price">
        {formatPrice(stock.price)}
      </p>
      <p className={`detail__change change change--${ready ? directionOf(percent) : 'flat'}`}>
        {ready
          ? `${formatSignedPrice(amount, percent)} (${formatPercent(percent)}) ${PERIOD_LABEL[period]}`
          : ' '}
      </p>

      {loading && <div className="chart-placeholder">Loading chart…</div>}
      {error && (
        <div className="chart-placeholder" role="alert">
          {error}. Pick a period to try again.
        </div>
      )}
      {!loading && !error && <PriceChart points={points} period={period} />}

      <div className="periods" role="group" aria-label="Period">
        {PERIODS.map((p) => (
          <button key={p} type="button" aria-pressed={p === period} onClick={() => setPeriod(p)}>
            {p}
          </button>
        ))}
      </div>
    </section>
  )
}

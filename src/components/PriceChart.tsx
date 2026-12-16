import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { changeBetween, directionOf, formatPercent, formatPointTime, formatPrice, formatSignedPrice } from '../format'
import type { HistoryPoint, Period } from '../types'

const WIDTH = 100
const PRESS_FOCUS_MS = 1000 // focus this soon after a press starts or ends is the press's own, not keyboard
const HEIGHT = 40

const HINT =
  'Hover, drag, or use the arrow keys to read past prices. Home and End jump to the start and end.'

/** Index of the point whose x is nearest to clientX; points are evenly spaced across [left, left+width]. */
export function nearestIndex(clientX: number, left: number, width: number, count: number) {
  if (count <= 1 || width <= 0) return 0
  const ratio = Math.min(1, Math.max(0, (clientX - left) / width))
  return Math.round(ratio * (count - 1))
}

interface Props {
  points: HistoryPoint[]
  period: Period
}

export function PriceChart({ points, period }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  // Adjust state while rendering: new data (points or period) discards any selection.
  const [prev, setPrev] = useState({ points, period })
  const activePointer = useRef<number | null>(null) // touch/pen contact currently down
  const lastPress = useRef<number | null>(null) // when the latest press started or ended; its compat focus follows within ms
  const hintId = useId()

  if (prev.points !== points || prev.period !== period) {
    setPrev({ points, period })
    setSelected(null)
  }

  if (points.length < 2) return null

  const count = points.length
  const last = count - 1
  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const range = max - min || 1
  const yOf = (price: number) => (HEIGHT - ((price - min) / range) * HEIGHT).toFixed(2)

  const coords = points.map((p, i) => `${((i / last) * WIDTH).toFixed(2)},${yOf(p.price)}`)
  const rising = prices[last] >= prices[0]
  const startY = yOf(prices[0])

  // Guard against a stale index from a discarded render with different data.
  const active = selected !== null && selected <= last ? selected : null
  const index = active ?? last

  const point = points[index]
  const { amount, percent } = changeBetween(prices[0], point.price)
  const direction = directionOf(percent)
  const price = formatPrice(point.price)
  const time = formatPointTime(point.time, period)
  const change = `${formatSignedPrice(amount, percent)} (${formatPercent(percent)})`
  const spoken =
    direction === 'flat'
      ? 'unchanged'
      : `${direction} ${formatPrice(Math.abs(amount))} (${Math.abs(percent).toFixed(2)}%)`
  const valueText = `${price}, ${time}, ${spoken} since start of period`

  const x = (index / last) * 100
  const y = (Number(yOf(point.price)) / HEIGHT) * 100

  const selectAt = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setSelected(nearestIndex(e.clientX, rect.left, rect.width, count))
  }

  const clear = () => {
    activePointer.current = null
    setSelected(null)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    lastPress.current = performance.now() // the focus this press causes is not keyboard focus
    if (e.pointerType === 'mouse') return
    activePointer.current = e.pointerId
    selectAt(e)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Capture can throw (InvalidStateError, or in jsdom); touch has implicit capture anyway.
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' || activePointer.current === e.pointerId) selectAt(e)
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    lastPress.current = performance.now() // a touch gets its compat focus after release, however long it was held
    // A mouse button release keeps hovering, so keep the readout.
    if (e.pointerType !== 'mouse') clear()
  }

  const onPointerCancel = () => {
    lastPress.current = performance.now()
    clear()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = active ?? last
    let next: number | null | undefined
    switch (e.key) {
      case 'ArrowLeft':
        next = Math.max(0, current - 1)
        break
      case 'ArrowRight':
        next = Math.min(last, current + 1)
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      case 'Escape':
        next = null
        break
      default:
        return
    }
    e.preventDefault()
    setSelected(next)
  }

  return (
    <figure className={`chart ${rising ? 'chart--up' : 'chart--down'}`}>
      <div
        className="chart__plot"
        role="slider"
        tabIndex={0}
        aria-label="Price history chart"
        aria-describedby={hintId}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={valueText}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={clear}
        onFocus={() => {
          // Only keyboard focus shows the last point; a tap's compat mousedown focus must not.
          // A press with no compat focus (touch scrub, cancel) goes stale after the window.
          const pressed = lastPress.current !== null && performance.now() - lastPress.current < PRESS_FOCUS_MS
          lastPress.current = null
          if (!pressed) setSelected((s) => s ?? last)
        }}
        onBlur={() => {
          lastPress.current = null
          setSelected(null)
        }}
        onKeyDown={onKeyDown}
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`0,${HEIGHT} ${coords.join(' ')} ${WIDTH},${HEIGHT}`} className="chart__area" />
          {/* Dashed line at the starting price: above it you're up, below it you're down. */}
          <line x1="0" x2={WIDTH} y1={startY} y2={startY} className="chart__start" vectorEffect="non-scaling-stroke" />
          <polyline points={coords.join(' ')} className="chart__line" vectorEffect="non-scaling-stroke" />
        </svg>
        {active !== null && (
          <>
            <div className="chart__guide" style={{ left: `${x}%` }} />
            <div className="chart__dot" style={{ left: `${x}%`, top: `${y}%` }} />
            <div
              className="chart__tooltip"
              aria-hidden="true"
              style={{ left: `${x}%`, transform: `translateX(-${x}%)` }}
            >
              <div>
                <strong>{price}</strong> <span className="muted">{time}</span>
              </div>
              <div className={`change change--${direction}`}>{change}</div>
            </div>
          </>
        )}
      </div>
      <span id={hintId} className="visually-hidden">
        {HINT}
      </span>
      <figcaption>
        <span>Low {formatPrice(min)}</span>
        <span>High {formatPrice(max)}</span>
      </figcaption>
    </figure>
  )
}

import { useState } from 'react'
import type { Stock } from '../types'
import { StockRow } from './StockRow'

interface Props {
  stocks: Stock[]
  watchlist: string[]
  onSelect: (symbol: string) => void
  onToggleWatch: (symbol: string) => void
}

export function StockList({ stocks, watchlist, onSelect, onToggleWatch }: Props) {
  const [onlyWatched, setOnlyWatched] = useState(false)
  const visible = onlyWatched ? stocks.filter((s) => watchlist.includes(s.symbol)) : stocks

  return (
    <section>
      <div className="filter" role="group" aria-label="Filter stocks">
        <button type="button" aria-pressed={!onlyWatched} onClick={() => setOnlyWatched(false)}>
          All stocks
        </button>
        <button type="button" aria-pressed={onlyWatched} onClick={() => setOnlyWatched(true)}>
          Watchlist ({watchlist.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="empty">
          {onlyWatched
            ? 'Your watchlist is empty. Tap the star on any stock to keep it here.'
            : 'Connecting to the market. Prices will appear in a moment.'}
        </p>
      ) : (
        <ul className="list">
          {visible.map((stock) => (
            <StockRow
              key={stock.symbol}
              stock={stock}
              watched={watchlist.includes(stock.symbol)}
              onSelect={onSelect}
              onToggleWatch={onToggleWatch}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

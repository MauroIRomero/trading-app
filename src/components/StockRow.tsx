import { changeBetween, directionOf, formatPercent, formatPrice } from '../format'
import type { Stock } from '../types'
import { StarButton } from './StarButton'

interface Props {
  stock: Stock
  watched: boolean
  onSelect: (symbol: string) => void
  onToggleWatch: (symbol: string) => void
}

export function StockRow({ stock, watched, onSelect, onToggleWatch }: Props) {
  const { percent } = changeBetween(stock.previousClose, stock.price)

  return (
    <li className="row">
      <button type="button" className="row__main" onClick={() => onSelect(stock.symbol)}>
        <span className="row__badge" aria-hidden="true">
          {stock.symbol.slice(0, 2)}
        </span>
        <span className="row__id">
          <strong>{stock.symbol}</strong>
          <span className="muted">{stock.name}</span>
        </span>
        <span className="row__quote">
          <span className="price">{formatPrice(stock.price)}</span>
          <span className={`change change--${directionOf(percent)}`}>{formatPercent(percent)}</span>
        </span>
      </button>
      <StarButton active={watched} symbol={stock.symbol} onToggle={() => onToggleWatch(stock.symbol)} />
    </li>
  )
}

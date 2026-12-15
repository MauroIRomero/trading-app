import { useState } from 'react'
import { StockDetail } from './components/StockDetail'
import { StockList } from './components/StockList'
import { ThemeToggle } from './components/ThemeToggle'
import { useStocks } from './hooks/useStocks'
import { useTheme } from './hooks/useTheme'
import { useWatchlist } from './hooks/useWatchlist'

const STATUS_LABEL = { connecting: 'Connecting', live: 'Live prices', offline: 'Reconnecting' }

export default function App() {
  const { stocks, status } = useStocks()
  const { watchlist, toggle } = useWatchlist()
  const { theme, toggle: toggleTheme } = useTheme()
  const [selected, setSelected] = useState<string | null>(null)

  // Look the stock up on every render so the detail view gets live prices too.
  const selectedStock = stocks.find((s) => s.symbol === selected)

  return (
    <main className="app">
      <header className="app__header">
        <h1>Markets</h1>
        <div className="app__tools">
          <span className={`status status--${status}`}>{STATUS_LABEL[status]}</span>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      {selectedStock ? (
        <StockDetail
          stock={selectedStock}
          watched={watchlist.includes(selectedStock.symbol)}
          onToggleWatch={toggle}
          onBack={() => setSelected(null)}
        />
      ) : (
        <StockList stocks={stocks} watchlist={watchlist} onSelect={setSelected} onToggleWatch={toggle} />
      )}
    </main>
  )
}

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StockList } from './StockList'

const stocks = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 1, previousClose: 1 },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 2, previousClose: 2 },
]

const setup = (watchlist: string[] = []) =>
  render(<StockList stocks={stocks} watchlist={watchlist} onSelect={() => {}} onToggleWatch={() => {}} />)

describe('StockList', () => {
  it('lists all stocks by default', () => {
    setup()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('filters to the watchlist', async () => {
    setup(['TSLA'])
    await userEvent.click(screen.getByRole('button', { name: /Watchlist/ }))
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('Tesla Inc.')).toBeInTheDocument()
  })

  it('shows a hint when the watchlist is empty', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: /Watchlist/ }))
    expect(screen.getByText('Your watchlist is empty. Tap the star on any stock to keep it here.')).toBeInTheDocument()
  })
})

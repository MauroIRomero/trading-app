import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as api from './api/history'
import App from './App'
import * as stocksHook from './hooks/useStocks'

const stocks = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 189.3, previousClose: 180 },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 248.9, previousClose: 250 },
]

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(stocksHook, 'useStocks').mockReturnValue({ stocks, status: 'live' })
  vi.spyOn(api, 'fetchHistory').mockResolvedValue([
    { time: 1, price: 1 },
    { time: 2, price: 2 },
  ])
})
afterEach(() => vi.restoreAllMocks())

describe('App', () => {
  it('lists stocks with connection status', () => {
    render(<App />)
    expect(screen.getByText('Live prices')).toBeInTheDocument()
    expect(screen.getByText('Tesla Inc.')).toBeInTheDocument()
  })

  it('opens a stock and goes back to the list', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('Apple Inc.'))
    expect(screen.getByRole('heading', { name: 'AAPL' })).toBeInTheDocument()
    await screen.findByRole('slider')

    await userEvent.click(screen.getByRole('button', { name: /Back/ }))
    expect(screen.getByText('Tesla Inc.')).toBeInTheDocument()
  })

  it('switches between light and dark mode', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument()
  })

  it('reflects a starred stock in the watchlist tab', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Add TSLA to watchlist' }))
    expect(screen.getByRole('button', { name: /Watchlist \(1\)/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Watchlist/ }))
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StockRow } from './StockRow'

const stock = { symbol: 'AAPL', name: 'Apple Inc.', price: 189.3, previousClose: 180 }

describe('StockRow', () => {
  it('shows name and formatted price', () => {
    render(<StockRow stock={stock} watched={false} onSelect={() => {}} onToggleWatch={() => {}} />)
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument()
    expect(screen.getByText('$189.30')).toBeInTheDocument()
  })

  it('shows the daily change, green when up', () => {
    render(<StockRow stock={stock} watched={false} onSelect={() => {}} onToggleWatch={() => {}} />)
    expect(screen.getByText('+5.17%')).toHaveClass('change--up')
  })

  it('selects the stock and toggles the star independently', async () => {
    const onSelect = vi.fn()
    const onToggleWatch = vi.fn()
    render(<StockRow stock={stock} watched={false} onSelect={onSelect} onToggleWatch={onToggleWatch} />)

    await userEvent.click(screen.getByText('Apple Inc.'))
    expect(onSelect).toHaveBeenCalledWith('AAPL')

    await userEvent.click(screen.getByRole('button', { name: /watchlist/ }))
    expect(onToggleWatch).toHaveBeenCalledWith('AAPL')
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})

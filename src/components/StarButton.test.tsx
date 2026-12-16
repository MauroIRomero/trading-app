import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StarButton } from './StarButton'

describe('StarButton', () => {
  it('offers to add when inactive and calls onToggle', async () => {
    const onToggle = vi.fn()
    render(<StarButton active={false} symbol="AAPL" onToggle={onToggle} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add AAPL to watchlist' }))
    expect(onToggle).toHaveBeenCalled()
  })

  it('has a tooltip that matches its state', () => {
    const { rerender } = render(<StarButton active={false} symbol="AAPL" onToggle={() => {}} />)
    expect(screen.getByRole('button')).toHaveAttribute('data-tooltip', 'Add to watchlist')

    rerender(<StarButton active symbol="AAPL" onToggle={() => {}} />)
    expect(screen.getByRole('button')).toHaveAttribute('data-tooltip', 'Remove from watchlist')
  })

  it('offers to remove when active', () => {
    render(<StarButton active symbol="AAPL" onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: 'Remove AAPL from watchlist' })).toHaveAttribute('aria-pressed', 'true')
  })
})

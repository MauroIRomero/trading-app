import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as api from '../api/history'
import { StockDetail } from './StockDetail'

const stock = { symbol: 'AAPL', name: 'Apple Inc.', price: 189.3, previousClose: 180 }
const points = [
  { time: 1, price: 10 },
  { time: 2, price: 12 },
]

const setup = (props = {}) =>
  render(<StockDetail stock={stock} watched={false} onToggleWatch={() => {}} onBack={() => {}} {...props} />)

afterEach(() => vi.restoreAllMocks())

describe('StockDetail', () => {
  it('shows the live price and loads the 1D chart first', async () => {
    const spy = vi.spyOn(api, 'fetchHistory').mockResolvedValue(points)
    setup()
    expect(screen.getByLabelText('Current price')).toHaveTextContent('$189.30')
    expect(await screen.findByRole('slider', { name: 'Price history chart' })).toBeInTheDocument()
    expect(spy).toHaveBeenCalledWith('AAPL', '1D')
  })

  it('shows the change over the selected period', async () => {
    vi.spyOn(api, 'fetchHistory').mockResolvedValue([
      { time: 1, price: 180 },
      { time: 2, price: 189.3 },
    ])
    setup()
    expect(await screen.findByText('+$9.30 (+5.17%) today')).toHaveClass('change--up')
  })

  it('reloads the chart when another period is picked', async () => {
    const spy = vi.spyOn(api, 'fetchHistory').mockResolvedValue(points)
    setup()
    await userEvent.click(screen.getByRole('button', { name: '1Y' }))
    expect(spy).toHaveBeenLastCalledWith('AAPL', '1Y')
    expect(screen.getByRole('button', { name: '1Y' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('clears the chart selection when the period changes', async () => {
    let release!: (p: typeof points) => void
    vi.spyOn(api, 'fetchHistory')
      .mockResolvedValueOnce(points)
      .mockReturnValueOnce(new Promise((resolve) => (release = resolve)))
    const { container } = setup()
    const slider = await screen.findByRole('slider')
    act(() => slider.focus())
    expect(slider).toHaveFocus()
    expect(container.querySelector('.chart__tooltip')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '1Y' }))
    expect(screen.getByText('Loading chart…')).toBeInTheDocument()
    expect(container.querySelector('.chart__tooltip')).not.toBeInTheDocument()

    await act(async () => release(points))
    await screen.findByRole('slider')
    expect(container.querySelector('.chart__tooltip')).not.toBeInTheDocument()
  })

  it('keeps the selected readout across live price ticks', async () => {
    vi.spyOn(api, 'fetchHistory').mockResolvedValue([...points, { time: 3, price: 11 }])
    const { container, rerender } = setup()
    const slider = await screen.findByRole('slider')
    act(() => slider.focus())
    await userEvent.keyboard('{ArrowLeft}')
    const tooltip = container.querySelector('.chart__tooltip')!
    const text = tooltip.textContent
    expect(slider).toHaveAttribute('aria-valuenow', '1')

    rerender(
      <StockDetail
        stock={{ ...stock, price: 195.5 }}
        watched={false}
        onToggleWatch={() => {}}
        onBack={() => {}}
      />,
    )
    expect(screen.getByLabelText('Current price')).toHaveTextContent('$195.50')
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '1')
    expect(container.querySelector('.chart__tooltip')).toHaveTextContent(text!)
  })

  it('shows an error when loading fails', async () => {
    vi.spyOn(api, 'fetchHistory').mockRejectedValue(new Error('boom'))
    setup()
    expect(await screen.findByRole('alert')).toHaveTextContent('boom. Pick a period to try again.')
  })

  it('wires up back and star buttons', async () => {
    vi.spyOn(api, 'fetchHistory').mockResolvedValue(points)
    const onBack = vi.fn()
    const onToggleWatch = vi.fn()
    setup({ onBack, onToggleWatch })

    await userEvent.click(screen.getByRole('button', { name: /Back/ }))
    await userEvent.click(screen.getByRole('button', { name: /watchlist/ }))
    expect(onBack).toHaveBeenCalled()
    expect(onToggleWatch).toHaveBeenCalledWith('AAPL')
    await screen.findByRole('slider')
  })
})

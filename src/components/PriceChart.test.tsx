import { render, screen } from '@testing-library/react'
import { PriceChart } from './PriceChart'

describe('PriceChart', () => {
  it('renders nothing with fewer than two points', () => {
    const { container } = render(<PriceChart points={[{ time: 1, price: 5 }]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows low/high and is green when price rose', () => {
    const points = [
      { time: 1, price: 10 },
      { time: 2, price: 20 },
    ]
    const { container } = render(<PriceChart points={points} />)
    expect(screen.getByRole('img', { name: 'Price history chart' })).toBeInTheDocument()
    expect(screen.getByText('Low $10.00')).toBeInTheDocument()
    expect(screen.getByText('High $20.00')).toBeInTheDocument()
    expect(container.querySelector('.chart--up')).toBeInTheDocument()
    expect(container.querySelector('.chart__start')).toBeInTheDocument()
  })

  it('is red when price fell', () => {
    const points = [
      { time: 1, price: 20 },
      { time: 2, price: 10 },
    ]
    const { container } = render(<PriceChart points={points} />)
    expect(container.querySelector('.chart--down')).toBeInTheDocument()
  })
})

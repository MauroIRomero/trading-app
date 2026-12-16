import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Period } from '../types'
import { PriceChart, nearestIndex } from './PriceChart'

describe('nearestIndex', () => {
  // 4 points across x in [100, 400]: points at 100, 200, 300, 400
  it('returns the exact index when on a point', () => {
    expect(nearestIndex(100, 100, 300, 4)).toBe(0)
    expect(nearestIndex(200, 100, 300, 4)).toBe(1)
    expect(nearestIndex(300, 100, 300, 4)).toBe(2)
    expect(nearestIndex(400, 100, 300, 4)).toBe(3)
  })

  it('picks the nearer point either side of a midpoint', () => {
    expect(nearestIndex(149, 100, 300, 4)).toBe(0)
    expect(nearestIndex(151, 100, 300, 4)).toBe(1)
    expect(nearestIndex(249, 100, 300, 4)).toBe(1)
    expect(nearestIndex(251, 100, 300, 4)).toBe(2)
  })

  it('clamps left of the start and right of the end', () => {
    expect(nearestIndex(-50, 100, 300, 4)).toBe(0)
    expect(nearestIndex(900, 100, 300, 4)).toBe(3)
  })

  it('handles two points', () => {
    expect(nearestIndex(0, 0, 100, 2)).toBe(0)
    expect(nearestIndex(49, 0, 100, 2)).toBe(0)
    expect(nearestIndex(51, 0, 100, 2)).toBe(1)
    expect(nearestIndex(100, 0, 100, 2)).toBe(1)
  })

  it('returns 0 for degenerate input', () => {
    expect(nearestIndex(50, 0, 100, 1)).toBe(0)
    expect(nearestIndex(50, 0, 0, 4)).toBe(0)
  })
})

describe('PriceChart', () => {
  it('renders nothing with fewer than two points', () => {
    const { container } = render(<PriceChart points={[{ time: 1, price: 5 }]} period="1D" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows low/high and is green when price rose', () => {
    const points = [
      { time: 1, price: 10 },
      { time: 2, price: 20 },
    ]
    const { container } = render(<PriceChart points={points} period="1D" />)
    const plot = screen.getByRole('slider', { name: 'Price history chart' })
    expect(plot).toHaveClass('chart__plot')
    expect(plot).toHaveAttribute('tabindex', '0')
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
    const { container } = render(<PriceChart points={points} period="1D" />)
    expect(container.querySelector('.chart--down')).toBeInTheDocument()
  })
})

describe('PriceChart readout', () => {
  const t0 = new Date(2026, 11, 7, 14, 30).getTime()
  const mk = (list: number[]) => list.map((price, i) => ({ time: t0 + i * 3600_000, price }))
  const points = mk([100, 105, 97.5, 100])

  // 4 points across x in [0, 300]: 0, 100, 200, 300
  function setup(period: Period = '1M') {
    const utils = render(<PriceChart points={points} period={period} />)
    const plot = screen.getByRole('slider')
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 300,
      bottom: 220,
      width: 300,
      height: 220,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect)
    return { ...utils, plot }
  }

  const tooltip = (c: HTMLElement) => c.querySelector<HTMLElement>('.chart__tooltip')
  const touch = { pointerType: 'touch', pointerId: 7 }
  const mouse = { pointerType: 'mouse', pointerId: 1 }

  it('shows no dot, guide or tooltip without a selection', () => {
    const { container, plot } = setup()
    expect(container.querySelector('.chart__dot')).not.toBeInTheDocument()
    expect(container.querySelector('.chart__guide')).not.toBeInTheDocument()
    expect(tooltip(container)).not.toBeInTheDocument()
    expect(plot).toHaveAttribute('aria-valuenow', '3')
  })

  describe('pointer', () => {
    it('mouse move over a point shows marker and its price', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      expect(container.querySelector('.chart__dot')).toBeInTheDocument()
      expect(container.querySelector('.chart__guide')).toBeInTheDocument()
      expect(tooltip(container)).toHaveTextContent('$105.00')
      expect(plot).toHaveAttribute('aria-valuenow', '1')
    })

    it('mouse between two points selects the nearer one', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 149, ...mouse })
      expect(plot).toHaveAttribute('aria-valuenow', '1')
      fireEvent.pointerMove(plot, { clientX: 151, ...mouse })
      expect(plot).toHaveAttribute('aria-valuenow', '2')
      expect(tooltip(container)).toHaveTextContent('$97.50')
    })

    it('touch press and drag right advances the selection', () => {
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 0, ...touch })
      expect(plot).toHaveAttribute('aria-valuenow', '0')
      expect(tooltip(container)).toHaveTextContent('$100.00')
      fireEvent.pointerMove(plot, { clientX: 100, ...touch })
      expect(plot).toHaveAttribute('aria-valuenow', '1')
      expect(tooltip(container)).toHaveTextContent('$105.00')
      fireEvent.pointerMove(plot, { clientX: 200, ...touch })
      expect(plot).toHaveAttribute('aria-valuenow', '2')
      fireEvent.pointerMove(plot, { clientX: 300, ...touch })
      expect(plot).toHaveAttribute('aria-valuenow', '3')
    })

    it('mouse leave hides readout and marker; Low/High caption still shown', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      expect(tooltip(container)).toBeInTheDocument()
      fireEvent.pointerLeave(plot, { ...mouse })
      expect(tooltip(container)).not.toBeInTheDocument()
      expect(container.querySelector('.chart__dot')).not.toBeInTheDocument()
      expect(screen.getByText('Low $97.50')).toBeInTheDocument()
      expect(screen.getByText('High $105.00')).toBeInTheDocument()
    })

    it('touch up hides readout', () => {
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      expect(tooltip(container)).toBeInTheDocument()
      fireEvent.pointerUp(plot, { clientX: 100, ...touch })
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('compat focus after a touch tap does not show a readout; later keyboard focus still does', () => {
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      fireEvent.pointerUp(plot, { clientX: 100, ...touch })
      act(() => plot.focus())
      expect(tooltip(container)).not.toBeInTheDocument()
      act(() => plot.blur())
      act(() => plot.focus())
      expect(tooltip(container)).toBeInTheDocument()
      expect(plot).toHaveAttribute('aria-valuenow', '3')
    })

    it('a touch scrub with no compat focus does not suppress a later keyboard Tab', async () => {
      const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      fireEvent.pointerMove(plot, { clientX: 200, ...touch })
      fireEvent.pointerUp(plot, { clientX: 200, ...touch })
      expect(tooltip(container)).not.toBeInTheDocument()
      now.mockReturnValue(10000)
      await userEvent.tab()
      expect(plot).toHaveFocus()
      expect(tooltip(container)).toBeInTheDocument()
      expect(plot).toHaveAttribute('aria-valuenow', '3')
      now.mockRestore()
    })

    it('compat focus after releasing a long press does not show a readout', () => {
      const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      now.mockReturnValue(2500)
      fireEvent.pointerUp(plot, { clientX: 100, ...touch })
      now.mockReturnValue(2510)
      act(() => plot.focus())
      expect(tooltip(container)).not.toBeInTheDocument()
      now.mockRestore()
    })

    it('touch cancel hides readout', () => {
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      fireEvent.pointerCancel(plot, { ...touch })
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('touch move without a down does nothing', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...touch })
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('touch moves after release do nothing', () => {
      const { container, plot } = setup()
      fireEvent.pointerDown(plot, { clientX: 100, ...touch })
      fireEvent.pointerUp(plot, { clientX: 100, ...touch })
      fireEvent.pointerMove(plot, { clientX: 200, ...touch })
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('mouse button release keeps the hover readout', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      fireEvent.pointerUp(plot, { clientX: 100, ...mouse })
      expect(tooltip(container)).toBeInTheDocument()
    })
  })

  describe('readout content', () => {
    it('gain readout', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      const tip = tooltip(container)!
      expect(tip).toHaveTextContent('$105.00')
      expect(tip).toHaveTextContent('+$5.00')
      expect(tip).toHaveTextContent('+5.00%')
      expect(tip.querySelector('.change')).toHaveClass('change--up')
      expect(plot.getAttribute('aria-valuetext')).toContain('up $5.00')
      expect(plot.getAttribute('aria-valuetext')).toContain('5.00%')
    })

    it('loss readout', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 200, ...mouse })
      const tip = tooltip(container)!
      expect(tip).toHaveTextContent('−$2.50')
      expect(tip).toHaveTextContent('−2.50%')
      expect(tip.querySelector('.change')).toHaveClass('change--down')
      expect(plot.getAttribute('aria-valuetext')).toContain('down $2.50')
    })

    it('flat readout has no sign', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 300, ...mouse })
      const tip = tooltip(container)!
      expect(tip).toHaveTextContent('$0.00')
      expect(tip).toHaveTextContent('0.00%')
      expect(tip.querySelector('.change')!.textContent).not.toMatch(/[+−]/)
      expect(tip.querySelector('.change')).toHaveClass('change--flat')
      expect(plot.getAttribute('aria-valuetext')).toContain('unchanged')
    })

    it("tooltip uses the period's time format", () => {
      const { container, plot, unmount } = setup('1D')
      fireEvent.pointerMove(plot, { clientX: 0, ...mouse })
      expect(tooltip(container)).toHaveTextContent('2:30 PM')
      unmount()
      const again = setup('1Y')
      fireEvent.pointerMove(again.plot, { clientX: 0, ...mouse })
      expect(tooltip(again.container)).toHaveTextContent('Dec 7, 2026')
    })

    it('anchors and clamps the tooltip at the first and last points', () => {
      const { container, plot } = setup()
      fireEvent.pointerMove(plot, { clientX: 0, ...mouse })
      expect(tooltip(container)!.style.left).toBe('0%')
      expect(tooltip(container)!.style.transform).toMatch(/^translateX\(-?0%\)$/) // jsdom normalizes -0% to 0%
      fireEvent.pointerMove(plot, { clientX: 300, ...mouse })
      expect(tooltip(container)!.style.left).toBe('100%')
      expect(tooltip(container)!.style.transform).toBe('translateX(-100%)')
    })
  })

  describe('keyboard and a11y', () => {
    it('focus with no selection selects the last point', async () => {
      const { container, plot } = setup()
      await userEvent.tab()
      expect(plot).toHaveFocus()
      expect(plot).toHaveAttribute('aria-valuenow', '3')
      expect(tooltip(container)).toBeInTheDocument()
    })

    it('Left/Right step one point and stop at the ends', async () => {
      const { plot } = setup()
      await userEvent.tab()
      await userEvent.keyboard('{ArrowLeft}')
      expect(plot).toHaveAttribute('aria-valuenow', '2')
      await userEvent.keyboard('{ArrowRight}{ArrowRight}')
      expect(plot).toHaveAttribute('aria-valuenow', '3')
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}')
      expect(plot).toHaveAttribute('aria-valuenow', '0')
    })

    it('Home/End jump to first/last; Escape clears; blur clears', async () => {
      const { container, plot } = setup()
      await userEvent.tab()
      await userEvent.keyboard('{Home}')
      expect(plot).toHaveAttribute('aria-valuenow', '0')
      await userEvent.keyboard('{End}')
      expect(plot).toHaveAttribute('aria-valuenow', '3')
      await userEvent.keyboard('{ArrowLeft}{Escape}')
      expect(tooltip(container)).not.toBeInTheDocument()
      await userEvent.keyboard('{ArrowLeft}')
      expect(tooltip(container)).toBeInTheDocument()
      await userEvent.tab()
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('prevents default on handled keys only', () => {
      const { plot } = setup()
      expect(fireEvent.keyDown(plot, { key: 'ArrowRight' })).toBe(false)
      expect(fireEvent.keyDown(plot, { key: 'a' })).toBe(true)
    })

    it('aria-valuetext describes price, time and change in words', async () => {
      const { plot } = setup()
      await userEvent.tab()
      await userEvent.keyboard('{Home}{ArrowRight}')
      expect(plot).toHaveAttribute(
        'aria-valuetext',
        '$105.00, Dec 7, up $5.00 (5.00%) since start of period',
      )
    })

    it('aria-describedby resolves to the hint text', () => {
      const { plot } = setup()
      expect(plot).toHaveAccessibleDescription(/arrow keys.*Home and End/)
    })
  })

  describe('data changes', () => {
    it('rerender with new points clears selection', () => {
      const { container, plot, rerender } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      expect(tooltip(container)).toBeInTheDocument()
      rerender(<PriceChart points={mk([1, 2, 3, 4])} period="1M" />)
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('rerender with new period clears selection', () => {
      const { container, plot, rerender } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      rerender(<PriceChart points={points} period="1Y" />)
      expect(tooltip(container)).not.toBeInTheDocument()
    })

    it('rerender with same points keeps selection', () => {
      const { container, plot, rerender } = setup()
      fireEvent.pointerMove(plot, { clientX: 100, ...mouse })
      rerender(<PriceChart points={points} period="1M" />)
      expect(tooltip(container)).toHaveTextContent('$105.00')
      expect(plot).toHaveAttribute('aria-valuenow', '1')
    })
  })
})

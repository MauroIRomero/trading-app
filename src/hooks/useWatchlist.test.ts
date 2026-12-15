import { act, renderHook } from '@testing-library/react'
import { useWatchlist } from './useWatchlist'

beforeEach(() => localStorage.clear())

describe('useWatchlist', () => {
  it('adds and removes symbols', () => {
    const { result } = renderHook(() => useWatchlist())
    act(() => result.current.toggle('AAPL'))
    expect(result.current.watchlist).toEqual(['AAPL'])
    act(() => result.current.toggle('AAPL'))
    expect(result.current.watchlist).toEqual([])
  })

  it('persists across mounts', () => {
    const first = renderHook(() => useWatchlist())
    act(() => first.result.current.toggle('TSLA'))
    first.unmount()

    const second = renderHook(() => useWatchlist())
    expect(second.result.current.watchlist).toEqual(['TSLA'])
  })

  it('ignores corrupted storage', () => {
    localStorage.setItem('watchlist', '{not json')
    const { result } = renderHook(() => useWatchlist())
    expect(result.current.watchlist).toEqual([])
  })
})

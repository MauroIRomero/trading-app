import { act, renderHook } from '@testing-library/react'
import { useStocks } from './useStocks'

class FakeSocket {
  static CONNECTING = 0
  static OPEN = 1
  static instances: FakeSocket[] = []
  readyState = FakeSocket.CONNECTING
  onopen = () => {}
  onclose = () => {}
  onmessage: (e: { data: string }) => void = () => {}
  close = vi.fn()
  constructor(public url: string) {
    FakeSocket.instances.push(this)
  }
}

beforeEach(() => {
  FakeSocket.instances = []
  vi.useFakeTimers()
  vi.stubGlobal('WebSocket', FakeSocket)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useStocks', () => {
  it('goes live and stores prices pushed by the socket', () => {
    const { result } = renderHook(() => useStocks())
    expect(result.current.status).toBe('connecting')

    const socket = FakeSocket.instances[0]
    act(() => socket.onopen())
    act(() => socket.onmessage({ data: JSON.stringify([{ symbol: 'AAPL', name: 'Apple', price: 1, previousClose: 1 }]) }))

    expect(result.current.status).toBe('live')
    expect(result.current.stocks[0].price).toBe(1)
  })

  it('reconnects after the connection drops', () => {
    const { result } = renderHook(() => useStocks())
    act(() => FakeSocket.instances[0].onclose())
    expect(result.current.status).toBe('offline')

    act(() => vi.advanceTimersByTime(2000))
    expect(FakeSocket.instances).toHaveLength(2)
  })

  it('closes an open socket on unmount without reconnecting', () => {
    const { unmount } = renderHook(() => useStocks())
    const socket = FakeSocket.instances[0]
    socket.readyState = FakeSocket.OPEN
    unmount()
    expect(socket.close).toHaveBeenCalled()
    act(() => socket.onclose())
    act(() => vi.advanceTimersByTime(5000))
    expect(FakeSocket.instances).toHaveLength(1)
  })

  it('waits for a connecting socket to open before closing it', () => {
    const { unmount } = renderHook(() => useStocks())
    const socket = FakeSocket.instances[0]
    unmount()
    expect(socket.close).not.toHaveBeenCalled()

    act(() => socket.onopen())
    expect(socket.close).toHaveBeenCalled()
  })
})

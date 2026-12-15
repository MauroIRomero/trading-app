import { fetchHistory } from './history'

afterEach(() => vi.unstubAllGlobals())

describe('fetchHistory', () => {
  it('requests the right URL and returns the points', async () => {
    const points = [{ time: 1, price: 10 }]
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => points })
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchHistory('AAPL', '1W')).resolves.toEqual(points)
    expect(fetchMock).toHaveBeenCalledWith('/api/history?symbol=AAPL&period=1W')
  })

  it('throws when the response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    await expect(fetchHistory('AAPL', '1D')).rejects.toThrow('500')
  })
})

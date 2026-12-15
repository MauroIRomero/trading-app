import { act, renderHook } from '@testing-library/react'
import { useTheme } from './useTheme'

const mockSystemDark = (dark: boolean) =>
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: dark }))

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})
afterEach(() => vi.unstubAllGlobals())

describe('useTheme', () => {
  it('follows the system setting when nothing is saved', () => {
    mockSystemDark(true)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('prefers a saved choice over the system setting', () => {
    mockSystemDark(true)
    localStorage.setItem('theme', 'light')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })

  it('toggles, updates <html> and remembers the choice', () => {
    mockSystemDark(false)
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggle())
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')

    act(() => result.current.toggle())
    expect(result.current.theme).toBe('light')
  })

  it('falls back to light when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })

  it('ignores an invalid saved value', () => {
    mockSystemDark(false)
    localStorage.setItem('theme', 'purple')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })
})

import { useState } from 'react'

const STORAGE_KEY = 'watchlist'

function load(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

/** Favourite symbols, saved in localStorage so they survive a reload. */
export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<string[]>(load)

  const toggle = (symbol: string) => {
    const next = watchlist.includes(symbol)
      ? watchlist.filter((s) => s !== symbol)
      : [...watchlist, symbol]
    setWatchlist(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  return { watchlist, toggle }
}

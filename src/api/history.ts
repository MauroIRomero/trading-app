import type { HistoryPoint, Period } from '../types'

export async function fetchHistory(symbol: string, period: Period): Promise<HistoryPoint[]> {
  const res = await fetch(`/api/history?symbol=${symbol}&period=${period}`)
  if (!res.ok) throw new Error(`Failed to load history (${res.status})`)
  return res.json()
}

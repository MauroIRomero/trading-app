const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export type Direction = 'up' | 'down' | 'flat'

export const formatPrice = (value: number) => money.format(value)

/** Change between two prices, in money and in percent. */
export function changeBetween(from: number, to: number) {
  return { amount: to - from, percent: from === 0 ? 0 : ((to - from) / from) * 100 }
}

// Anything that rounds to 0.00% is shown as flat, so we never print "−0.00%".
export function directionOf(percent: number): Direction {
  const rounded = Math.round(percent * 100)
  return rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
}

const signOf = (direction: Direction) => (direction === 'up' ? '+' : direction === 'down' ? '−' : '')

export function formatPercent(percent: number) {
  return `${signOf(directionOf(percent))}${Math.abs(percent).toFixed(2)}%`
}

export function formatSignedPrice(amount: number, percent: number) {
  return `${signOf(directionOf(percent))}${formatPrice(Math.abs(amount))}`
}

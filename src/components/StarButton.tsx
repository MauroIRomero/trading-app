interface Props {
  active: boolean
  symbol: string
  onToggle: () => void
}

export function StarButton({ active, symbol, onToggle }: Props) {
  return (
    <button
      type="button"
      className="star"
      aria-pressed={active}
      aria-label={`${active ? 'Remove' : 'Add'} ${symbol} ${active ? 'from' : 'to'} watchlist`}
      data-tooltip={active ? 'Remove from watchlist' : 'Add to watchlist'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

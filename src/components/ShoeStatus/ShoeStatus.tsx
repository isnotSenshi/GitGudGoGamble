import './ShoeStatus.css'

const TOTAL_CARDS = 416

interface ShoeStatusProps {
  cardsPlayed: number
  cardsToCut:  number
  lastHand:    number
}

export default function ShoeStatus({ cardsPlayed, cardsToCut, lastHand }: ShoeStatusProps) {
  const decksRemaining = (TOTAL_CARDS - cardsPlayed) / 52
  const fillPct        = (cardsPlayed / TOTAL_CARDS) * 100
  const cutPct         = (cardsToCut  / TOTAL_CARDS) * 100
  const toCorte        = cardsToCut - cardsPlayed
  const nearCut        = cardsPlayed >= cardsToCut - 20

  return (
    <div className="shoe-status">
      <span className="shoe-section-label">Shoe Status</span>

      <div className="shoe-played-row">
        <span className="shoe-played-label">Cards Played</span>
        <span className="shoe-played-value">{cardsPlayed} / {TOTAL_CARDS}</span>
      </div>

      <div className="shoe-bar-wrap">
        <div className="shoe-bar-track">
          <div
            className={`shoe-bar-fill ${nearCut ? 'warn' : ''}`}
            style={{ width: `${fillPct}%` }}
          />
          <div className="shoe-cut-marker" style={{ left: `${cutPct}%` }} />
        </div>
        <div className="shoe-bar-labels">
          <span>0</span>
          <span>cut ~{cardsToCut}</span>
          <span>{TOTAL_CARDS}</span>
        </div>
      </div>

      <div className="shoe-stats-row">
        <div className="shoe-stat">
          <span className="shoe-stat-label">Decks left</span>
          <span className="shoe-stat-value">{decksRemaining.toFixed(1)}</span>
        </div>
        <div className="shoe-stat">
          <span className="shoe-stat-label">To cut</span>
          <span className={`shoe-stat-value ${nearCut ? 'warn' : ''}`}>{toCorte < 0 ? toCorte : `~${toCorte}`}</span>
        </div>
        <div className="shoe-stat">
          <span className="shoe-stat-label">Last hand</span>
          <span className="shoe-stat-value">{lastHand > 0 ? `#${lastHand}` : '—'}</span>
        </div>
      </div>
    </div>
  )
}

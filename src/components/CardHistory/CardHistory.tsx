import './CardHistory.css'

interface CardHistoryProps {
  cards: number[]
}

function cardLabel(n: number): string {
  if (n === 1) return 'A'
  return String(n)
}

function hiloClass(n: number): string {
  if (n >= 2 && n <= 6) return 'plus'
  if (n >= 7 && n <= 9) return 'zero'
  return 'minus'  // 1 (A) and 10
}

export default function CardHistory({ cards }: CardHistoryProps) {
  return (
    <div className="card-history-wrap">
      <div className="card-history-header">
        <span className="card-history-title">Card History</span>
        <div className="card-history-legend">
          <span className="legend-item plus">green +1</span>
          <span className="legend-sep">·</span>
          <span className="legend-item minus">red −1</span>
          <span className="legend-sep">·</span>
          <span className="legend-item zero">grey 0</span>
        </div>
      </div>
      <div className="card-history-grid">
        {cards.map((card, i) => (
          <span key={i} className={`card-chip ${hiloClass(card)}`}>
            {cardLabel(card)}
          </span>
        ))}
      </div>
    </div>
  )
}

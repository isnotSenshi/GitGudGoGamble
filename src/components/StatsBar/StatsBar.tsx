import './StatsBar.css'

interface StatsBarProps {
  runningCount:  number
  trueCount:     number
  bankroll:      number
  sessionProfit: number
}

function format$$$(n: number): string {
  return Math.abs(n).toLocaleString('en-US')
}

export default function StatsBar({ runningCount, trueCount, bankroll, sessionProfit }: StatsBarProps) {
  const rcSign   = runningCount >= 0 ? '+' : ''
  const tcSign   = trueCount   >= 0 ? '+' : ''
  const profSign = sessionProfit >= 0 ? '+' : '-'

  return (
    <div className="statsbar">
      <div className="stat-card">
        <span className="stat-label">Running Count</span>
        <span className={`stat-value rc ${runningCount > 0 ? 'pos' : runningCount < 0 ? 'neg' : ''}`}>
          {rcSign}{runningCount}
        </span>
      </div>

      <div className="stat-card">
        <span className="stat-label">True Count</span>
        <span className={`stat-value tc ${trueCount >= 3 ? 'pos' : trueCount < 0 ? 'neg' : ''}`}>
          {tcSign}{trueCount.toFixed(1)}
        </span>
      </div>

      <div className="stat-card">
        <span className="stat-label">Bankroll</span>
        <span className="stat-value bankroll">{format$$$(bankroll)}</span>
        <span className="stat-currency">$$$</span>
      </div>

      <div className="stat-card">
        <span className="stat-label">Session Profit</span>
        <span className={`stat-value profit ${sessionProfit >= 0 ? 'pos' : 'neg'}`}>
          {profSign}{format$$$(sessionProfit)}
        </span>
        <span className="stat-currency">$$$</span>
      </div>
    </div>
  )
}

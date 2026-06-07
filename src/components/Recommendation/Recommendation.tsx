import './Recommendation.css'

interface RecommendationProps {
  action:    boolean
  betAmount: number
  trueCount: number
}

export default function Recommendation({ action, betAmount, trueCount }: RecommendationProps) {
  const tcSign = trueCount >= 0 ? '+' : ''

  return (
    <div className={`recommendation ${action ? 'bet' : 'observe'}`}>
      <div className="rec-left">
        <span className="rec-label">CURRENT RECOMMENDATION</span>
        <span className="rec-action">{action ? 'BET' : 'OBSERVE'}</span>
        <span className="rec-detail">
          {action
            ? `TC ${tcSign}${trueCount.toFixed(1)} — player edge confirmed`
            : `TC ${tcSign}${trueCount.toFixed(1)} — waiting for edge`}
        </span>
      </div>

      {action && (
        <div className="rec-right">
          <span className="rec-amount-label">suggested amount</span>
          <span className="rec-amount">{betAmount.toLocaleString('en-US')}</span>
          <span className="rec-currency">$$$</span>
        </div>
      )}
    </div>
  )
}

import './CardDistribution.css'

interface CardDistributionProps {
  plusCount:  number
  zeroCount:  number
  minusCount: number
}

export default function CardDistribution({ plusCount, zeroCount, minusCount }: CardDistributionProps) {
  return (
    <div className="card-dist">
      <span className="card-dist-label">Card Distribution</span>
      <div className="card-dist-row">
        <div className="dist-box plus">
          <span className="dist-value-label">+1</span>
          <span className="dist-count">{plusCount}</span>
        </div>
        <div className="dist-box zero">
          <span className="dist-value-label">0</span>
          <span className="dist-count">{zeroCount}</span>
        </div>
        <div className="dist-box minus">
          <span className="dist-value-label">−1</span>
          <span className="dist-count">{minusCount}</span>
        </div>
      </div>
    </div>
  )
}

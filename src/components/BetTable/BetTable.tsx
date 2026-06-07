import './BetTable.css'
import type { Bet_Table } from '../../db/types'

interface BetTableProps {
  trueCount: number
  betTable: Bet_Table
}

function getActiveTier(tc: number): number {
  if (tc >= 6) return 4
  if (tc >= 5) return 3
  if (tc >= 4) return 2
  if (tc >= 3) return 1
  return 0
}

export default function BetTable({ trueCount, betTable }: BetTableProps) {
  const activeTier = getActiveTier(trueCount)

  const tiers = [
    { label: 'TC < +3', amount: betTable.tc_under_3, description: 'Observe' },
    { label: 'TC +3', amount: betTable.tc_3, description: null },
    { label: 'TC +4', amount: betTable.tc_4, description: null },
    { label: 'TC +5', amount: betTable.tc_5, description: null },
    { label: 'TC +6', amount: betTable.tc_6, description: null },
  ]

  return (
    <div className="bet-table-wrap">
      <span className="bet-table-title">Bet Table</span>
      <div className="bet-table">
        {tiers.map((tier, i) => (
          <div key={tier.label} className={`bet-tier ${i === activeTier ? 'active' : ''}`}>
            <span className="tier-label">{tier.label}</span>
            <span className="tier-amount">
              {tier.description ?? `${tier.amount.toLocaleString('en-US')} $$$`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import './LastBets.css'
import type { Last_Bet } from '../../db/types'

interface LastBetsProps {
  bets: Last_Bet[]
  maxBet: number
}

function format$$$(n: number): string {
  return Math.abs(n).toLocaleString('en-US')
}

export default function LastBets({ bets, maxBet }: LastBetsProps) {
  const listRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new hands arrive
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [bets.length])

  return (
    <div className="last-bets-wrap">
      <span className="last-bets-title">Last Bets</span>
      <div className="last-bets-list" ref={listRef}>
        {bets.length === 0 && (
          <span className="last-bets-empty">No hands recorded</span>
        )}
        {bets.map((bet, i) => {
          const { amount, profit, hand_tc } = bet
          const tcSign = hand_tc >= 0 ? '+' : ''

          const outcome =
            profit === amount * 1.5 ? 'blackjack' :
              profit === amount * 2 || profit === -amount * 2 ? 'double' :
                profit > 0 ? 'win' :
                  profit === 0 ? 'push' :
                    profit > -amount ? 'surrender' :
                      'loss'

          const outcomeTag: Record<string, string> = {
            double: 'DB', blackjack: 'BJ', win: 'WN',
            push: 'PS', surrender: 'SR', loss: 'LS',
          }

          const sign = profit > 0 ? '+' : profit < 0 ? '-' : ''

          return (
            <div key={i} className="last-bets-row">
              <span className="lb-hand">Hand #{bet.hand}</span>
              <span className={`lb-tc ${hand_tc >= 0 ? 'pos' : 'neg'}`}>TC {tcSign}{hand_tc.toFixed(1)}</span>
              <span className="lb-bet">{format$$$(amount)} $$$</span>
              <div className="lb-bar-wrap">
                <span className={`lb-bar-tag ${outcome}`}>{outcomeTag[outcome]}</span>
                <div className="lb-bar-track">
                  <div
                    className={`lb-bar ${outcome}`}
                    style={{ width: `${Math.min(100, maxBet > 0 ? Math.abs(profit) / maxBet * 100 : 0)}%` }}
                  />
                </div>
              </div>
              <span className={`lb-profit ${outcome === 'blackjack' ? 'blackjack' : outcome === 'double' ? 'double' : outcome === 'push' ? 'push' : profit > 0 ? 'pos' : profit < 0 ? 'neg' : ''}`}>
                {sign}{format$$$(profit)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

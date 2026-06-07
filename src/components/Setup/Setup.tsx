import { useState } from 'react'
import './Setup.css'

const MULTIPLES = [5, 10, 20, 50, 100, 200]

interface Props {
  onConfirm: (bankroll: number, betMultiple: number, minBet: number) => void
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US')
}

function parseInput(raw: string): number {
  const digits = raw.replace(/\D/g, '')
  return digits ? parseInt(digits, 10) : 0
}

export default function Setup({ onConfirm }: Props) {
  const [bankroll, setBankroll] = useState(200000)
  const [betMultiple, setBetMultiple] = useState(200)
  const [minBet, setMinBet] = useState(200)

  return (
    <div className="setup-overlay">
      <div className="setup-container">
        <div className="setup-header">
          <h1 className="setup-title">GITGUDGOGAMBLING</h1>
          <span className="setup-subtitle">New Session</span>
        </div>

        <div className="setup-panel">
          <span className="setup-panel-label">Initial Bankroll</span>
          <div className="setup-input-row">
            <input
              className="setup-input"
              type="text"
              value={bankroll > 0 ? formatNum(bankroll) : ''}
              onChange={e => setBankroll(parseInput(e.target.value))}
              placeholder="200,000"
            />
            <span className="setup-currency">$$$</span>
          </div>
        </div>

        <div className="setup-panel">
          <span className="setup-panel-label">Bet Multiple</span>
          <div className="setup-btn-group">
            {MULTIPLES.map(m => (
              <button
                key={m}
                className={`setup-mult-btn ${betMultiple === m ? 'active' : ''}`}
                onClick={() => setBetMultiple(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="setup-panel">
          <span className="setup-panel-label">Minimum Bet</span>
          <div className="setup-input-row">
            <input
              className="setup-input"
              type="text"
              value={minBet > 0 ? formatNum(minBet) : ''}
              onChange={e => setMinBet(parseInput(e.target.value))}
              placeholder="200"
            />
            <span className="setup-currency">$$$</span>
          </div>
        </div>

        <div className="setup-panel">
          <span className="setup-panel-label">Kelly Minimums</span>
          <div className="setup-kelly-preview">
            <div className="setup-kelly-row">
              <span className="setup-kelly-label">¼ Kelly</span>
              <span className="setup-kelly-value">{formatNum(minBet)} $$$</span>
            </div>
            <div className="setup-kelly-row">
              <span className="setup-kelly-label">½ Kelly</span>
              <span className="setup-kelly-value">{formatNum(minBet * 2)} $$$</span>
            </div>
            <div className="setup-kelly-row">
              <span className="setup-kelly-label">1× Kelly</span>
              <span className="setup-kelly-value">{formatNum(minBet * 4)} $$$</span>
            </div>
          </div>
        </div>

        <button
          className="setup-confirm-btn"
          onClick={() => onConfirm(bankroll, betMultiple, minBet)}
          disabled={bankroll <= 0 || minBet <= 0}
        >
          Start Session
        </button>
      </div>
    </div>
  )
}

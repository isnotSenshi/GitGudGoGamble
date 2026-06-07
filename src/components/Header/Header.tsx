import { useState, useRef, useEffect } from 'react'
import type { ShoeList } from '../../db/types'
import './Header.css'

interface HeaderProps {
  shoeNumber: number
  isActive: boolean
  shoes: ShoeList | null
  onSwitchShoe: (key: string) => void
  onDeleteShoe: (key: string) => void
  onResetShoes: () => void
  onSimulate: () => void
  simulating: boolean
  autoSimulating: boolean
  onToggleAuto: () => void
  simulatingLive: boolean
  livePaused: boolean
  onSimulateLive: () => void
  onPauseLive: () => void
  onResumeLive: () => void
  safetyEnabled: boolean
  safetyTarget: number
  onToggleSafety: () => void
  onSafetyTargetChange: (pct: number) => void
}

const SAFETY_OPTIONS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]

export default function Header({ shoeNumber, isActive, shoes, onSwitchShoe, onDeleteShoe, onResetShoes, onSimulate, simulating, autoSimulating, onToggleAuto, simulatingLive, livePaused, onSimulateLive, onPauseLive, onResumeLive, safetyEnabled, safetyTarget, onToggleSafety, onSafetyTargetChange }: HeaderProps) {
  const [open, setOpen] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const safetyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false)
      if (safetyRef.current && !safetyRef.current.contains(e.target as Node)) setSafetyOpen(false)
    }
    if (open || safetyOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open, safetyOpen])

  return (
    <header className="header">
      <div className="header-left">
        <span className="header-logo">GGGG</span>
        <span className="header-subtitle">Git Good, Go Gamble!</span>
      </div>

      <div className="header-meta">
        <span className="badge-live">v1.0</span>
        <span className="header-stat">8 decks</span>
        <span className="header-stat">BJ 3:2</span>

        <div className="shoe-picker" ref={dropdownRef}>
          <button className="shoe-picker-btn" onClick={() => setOpen(o => !o)}>
            Shoe #{shoeNumber}
            {shoes && <span className="shoe-counter">{shoes.totalShoes}</span>}
            <span className={`shoe-picker-arrow ${open ? 'open' : ''}`}>▾</span>
          </button>
          <button className="shoe-reset-btn" onClick={onResetShoes} title="Reset all shoes">↺</button>
          <div className="safety-wrap" ref={safetyRef}>
            <button
              className={`safety-btn ${safetyEnabled ? 'on' : ''}`}
              onClick={onToggleSafety}
              title="Stop auto when profit target % is reached"
            >
              🔒
            </button>
            <button
              className={`safety-select-btn ${safetyEnabled ? 'on' : ''}`}
              onClick={() => setSafetyOpen(o => !o)}
            >
              {safetyTarget}%
              <span className={`shoe-picker-arrow ${safetyOpen ? 'open' : ''}`}>▾</span>
            </button>
            {safetyOpen && (
              <div className="safety-dropdown">
                {SAFETY_OPTIONS.map(p => (
                  <button
                    key={p}
                    className={`safety-option ${p === safetyTarget ? 'active' : ''}`}
                    onClick={() => { onSafetyTargetChange(p); setSafetyOpen(false) }}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            )}
          </div>

          {open && shoes && (
            <div className="shoe-picker-dropdown">
              {shoes.items.map(shoe => (
                <div
                  key={shoe.key}
                  className={`shoe-picker-item ${shoe.key === shoes.currentKey ? 'current' : ''}`}
                >
                  <button
                    className="shoe-picker-label"
                    onClick={() => {
                      if (shoe.key !== shoes.currentKey) {
                        onSwitchShoe(shoe.key)
                        setOpen(false)
                      }
                    }}
                  >
                    <span className={`shoe-dot ${shoe.active ? 'active' : shoe.profit > 0 ? 'profit' : shoe.profit < 0 ? 'loss' : ''}`} />
                    Shoe #{shoe.shoe_number}
                    {shoe.key === shoes.currentKey && <span className="shoe-current-tag">current</span>}
                  </button>
                  {shoes.items.length > 1 && (
                    <button
                      className="shoe-picker-delete"
                      onClick={() => { onDeleteShoe(shoe.key); setOpen(false) }}
                      title="Delete"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="header-right">
        <button
          className={`auto-sim-btn ${autoSimulating ? 'on' : ''}`}
          onClick={onToggleAuto}
        >
          {autoSimulating ? '⏹ Auto' : '▶ Auto'}
        </button>
        <button
          className="simulate-btn live-btn"
          onClick={simulatingLive ? (livePaused ? onResumeLive : onPauseLive) : onSimulateLive}
          disabled={!simulatingLive && (simulating || autoSimulating)}
        >
          {simulatingLive ? (livePaused ? '▶ Live' : '⏸ Live') : '◉ Live'}
        </button>
        <button
          className="simulate-btn"
          onClick={onSimulate}
          disabled={simulating || autoSimulating || simulatingLive}
        >
          {simulating && !autoSimulating ? 'Simulating...' : 'Simulate'}
        </button>
      </div>
    </header>
  )
}

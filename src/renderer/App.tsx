import { useState, useEffect, useCallback, useRef } from 'react'
import Setup from '../components/Setup/Setup'
import Header from '../components/Header/Header'
import StatsBar from '../components/StatsBar/StatsBar'
import Recommendation from '../components/Recommendation/Recommendation'
import BetTable from '../components/BetTable/BetTable'
import LastBets from '../components/LastBets/LastBets'
import CardHistory from '../components/CardHistory/CardHistory'
import Mascot from '../components/Mascot/Mascot'
import ShoeStatus from '../components/ShoeStatus/ShoeStatus'
import KellySelector from '../components/KellySelector/KellySelector'
import CardDistribution from '../components/CardDistribution/CardDistribution'
import type { App_State, KellySystem, ShoeList } from '../db/types'
import './App.css'

export default function App() {
  const [state, setState] = useState<App_State | null>(null)
  const [shoes, setShoes] = useState<ShoeList | null>(null)
  const [simulating, setSimulating] = useState(false)
  const [simulatingLive, setSimulatingLive] = useState(false)
  const [livePaused, setLivePaused] = useState(false)
  const [autoSimulating, setAutoSimulating] = useState(false)
  const autoRef = useRef(false)
  const [kelly, setKelly] = useState<KellySystem>('quarter')

  const [showSetup, setShowSetup] = useState(true)

  const [safetyEnabled, setSafetyEnabled] = useState(false)
  const [safetyTarget, setSafetyTarget] = useState(10)
  const safetyEnabledRef = useRef(false)
  const safetyTargetRef = useRef(10)
  const safetyBaselineRef = useRef<number | null>(null)
  const bankrollRef = useRef<number>(200000)

  const refreshShoes = useCallback(() => {
    window.api.invoke('get-shoe-list').then((s) => setShoes(s as ShoeList))
  }, [])

  useEffect(() => {
    const handler = (newState: unknown) => {
      const s = newState as App_State
      setState(s)
      bankrollRef.current = s.stats.bankroll
      refreshShoes()
    }
    window.api.on('state-update', handler)
    window.api.invoke('get-state').then((s) => {
      const appState = s as App_State
      setState(appState)
      bankrollRef.current = appState.stats.bankroll
    })
    window.api.invoke('get-kelly').then((k) => setKelly(k as KellySystem))
    refreshShoes()
    return () => window.api.off('state-update', handler)
  }, [refreshShoes])

  const handleSwitchShoe = useCallback((key: string) => {
    window.api.invoke('switch-shoe', key)
  }, [])

  const handleDeleteShoe = useCallback((key: string) => {
    window.api.invoke('delete-shoe', key)
  }, [])

  const handleResetShoes = useCallback(() => {
    window.api.invoke('reset-shoes')
  }, [])

  const runSimLoop = useCallback(() => {
    if (!autoRef.current) return
    setSimulating(true)
    window.api.invoke('simulate-shoe').then(() => {
      if (!autoRef.current) { setSimulating(false); return }

      if (safetyEnabledRef.current && safetyBaselineRef.current !== null) {
        window.api.invoke('get-state').then((s) => {
          const bankroll = (s as App_State).stats.bankroll
          const target = safetyBaselineRef.current! * (1 + safetyTargetRef.current / 100)
          if (bankroll >= target) {
            autoRef.current = false
            setAutoSimulating(false)
            setSimulating(false)
          } else {
            runSimLoop()
          }
        })
      } else {
        runSimLoop()
      }
    }).catch(() => setSimulating(false))
  }, [])

  const handleSimulate = useCallback(() => {
    setSimulating(true)
    window.api.invoke('simulate-shoe').finally(() => setSimulating(false))
  }, [])

  const handleSimulateLive = useCallback(() => {
    setSimulatingLive(true)
    setLivePaused(false)
    window.api.invoke('simulate-live').finally(() => { setSimulatingLive(false); setLivePaused(false) })
  }, [])

  const handlePauseLive = useCallback(() => {
    window.api.invoke('pause-live')
    setLivePaused(true)
  }, [])

  const handleResumeLive = useCallback(() => {
    window.api.invoke('resume-live')
    setLivePaused(false)
  }, [])

  const handleKellyChange = useCallback((system: KellySystem) => {
    setKelly(system)
    window.api.invoke('set-kelly', system)
  }, [])

  const handleToggleAuto = useCallback(() => {
    if (autoRef.current) {
      autoRef.current = false
      setAutoSimulating(false)
    } else {
      autoRef.current = true
      setAutoSimulating(true)
      if (safetyEnabledRef.current) {
        safetyBaselineRef.current = bankrollRef.current
      }
      runSimLoop()
    }
  }, [runSimLoop])

  const handleToggleSafety = useCallback(() => {
    const next = !safetyEnabledRef.current
    safetyEnabledRef.current = next
    setSafetyEnabled(next)
    if (next) safetyBaselineRef.current = bankrollRef.current
    else safetyBaselineRef.current = null
  }, [])

  const handleSafetyTargetChange = useCallback((pct: number) => {
    safetyTargetRef.current = pct
    setSafetyTarget(pct)
  }, [])

  const handleSessionConfirm = useCallback(async (bankroll: number, betMultiple: number, minBet: number) => {
    await window.api.invoke('init-session', { initial_bankroll: bankroll, bet_multiple: betMultiple, min_bet: minBet })
    const k = await window.api.invoke('get-kelly')
    setKelly(k as KellySystem)
    refreshShoes()
    setShowSetup(false)
  }, [refreshShoes])

  if (showSetup) return <Setup onConfirm={handleSessionConfirm} />
  if (!state) return null

  const { header, shoe_state, stats, recommendation, bet_table, last_bets, card_history } = state

  return (
    <div className="app-layout">
      <Header
        shoeNumber={header.shoe_number}
        isActive={header.active}
        shoes={shoes}
        onSwitchShoe={handleSwitchShoe}
        onDeleteShoe={handleDeleteShoe}
        onResetShoes={handleResetShoes}
        onSimulate={handleSimulate}
        simulating={simulating}
        autoSimulating={autoSimulating}
        onToggleAuto={handleToggleAuto}
        simulatingLive={simulatingLive}
        livePaused={livePaused}
        onSimulateLive={handleSimulateLive}
        onPauseLive={handlePauseLive}
        onResumeLive={handleResumeLive}
        safetyEnabled={safetyEnabled}
        safetyTarget={safetyTarget}
        onToggleSafety={handleToggleSafety}
        onSafetyTargetChange={handleSafetyTargetChange}
      />

      <div className="app-body">
        <aside className="app-sidebar">
          <Mascot imagePath={'./images/jk.png'} />
          <CardDistribution
            plusCount={shoe_state.card_distribution.positive}
            zeroCount={shoe_state.card_distribution.zero}
            minusCount={shoe_state.card_distribution.negative}
          />
          <CardHistory cards={card_history} />
        </aside>

        <main className="app-main">
          <StatsBar
            runningCount={stats.running_count}
            trueCount={stats.true_count}
            bankroll={stats.bankroll}
            sessionProfit={stats.profit_session}
          />
          <ShoeStatus
            cardsPlayed={shoe_state.cards_played}
            cardsToCut={shoe_state.cards_to_cut}
            lastHand={last_bets[last_bets.length - 1]?.hand ?? 0}
          />
          <KellySelector value={kelly} onChange={handleKellyChange} />
          <Recommendation
            action={recommendation.action}
            betAmount={recommendation.suggested_amount}
            trueCount={stats.true_count}
          />
          <BetTable
            trueCount={stats.true_count}
            betTable={bet_table}
          />
          <LastBets bets={last_bets} maxBet={bet_table.tc_6} />
        </main>
      </div>
    </div>
  )
}

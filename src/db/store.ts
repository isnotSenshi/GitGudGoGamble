import fs from 'fs'
import path from 'path'
import { App_State, Data_File, KellySystem, SessionConfig, ShoeList } from './types'

const DEFAULT_SESSION_CONFIG: SessionConfig = {
  initial_bankroll: 200000,
  bet_multiple: 200,
  min_bet: 200,
}

const SHOE_DEFAULTS: App_State = {
  header: {
    shoe_number: 1,
    active: true,
  },
  shoe_state: {
    cards_played: 0,
    decks_remaining: 2,
    cards_to_cut: 230,
    card_distribution: {
      positive: 0,
      zero: 0,
      negative: 0,
    },
  },
  stats: {
    running_count: 0,
    true_count: 0,
    bankroll: 200000,
    profit_session: 0,
  },
  recommendation: {
    action: false,
    suggested_amount: 0,
  },
  bet_table: {
    tc_under_3: 0,
    tc_3: 200,
    tc_4: 800,
    tc_5: 1000,
    tc_6: 1200,
  },
  last_bets: [],
  card_history: [],
}

let filePath: string
let data: Data_File
let listener: ((s: App_State) => void) | null = null

export function onStateChange(callback: (s: App_State) => void): void {
  listener = callback
}

function save(): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
}

export function initStore(appPath: string): void {
  filePath = path.join(appPath, 'data.json')
  const fresh = (): Data_File => ({
    current_shoe: 'shoe_1',
    shoes: { shoe_1: structuredClone(SHOE_DEFAULTS) },
    kelly_system: 'quarter',
    total_shoes: 0,
    session_config: DEFAULT_SESSION_CONFIG,
  })
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Data_File
      data = parsed.shoes && parsed.current_shoe && parsed.shoes[parsed.current_shoe] ? parsed : fresh()
    } catch {
      data = fresh()
    }
  } else {
    data = fresh()
  }
  save()
}

export function getState(): App_State {
  return data.shoes[data.current_shoe]
}

export function setState(patch: Partial<App_State>): void {
  data.shoes[data.current_shoe] = { ...data.shoes[data.current_shoe], ...patch }
  save()
  listener?.(getState())
}

const KELLY_MULT: Record<KellySystem, number> = { quarter: 0.00125, half: 0.0025, full: 0.005 }

function kellyMin(system: KellySystem, minBet: number): number {
  return system === 'quarter' ? minBet : system === 'half' ? minBet * 2 : minBet * 4
}

function calcBetTable(bankroll: number, system: KellySystem, minBet: number, betMultiple: number): App_State['bet_table'] {
  const mult = KELLY_MULT[system]
  const min  = kellyMin(system, minBet)
  const calc = (tc: number) => Math.max(min, Math.round(bankroll * (tc - 1) * mult / betMultiple) * betMultiple)
  return { tc_under_3: 0, tc_3: min, tc_4: calc(4), tc_5: calc(5), tc_6: calc(6) }
}

export function initSession(config: SessionConfig): void {
  const kelly = data?.kelly_system ?? 'quarter'
  const shoe = structuredClone(SHOE_DEFAULTS)
  shoe.stats.bankroll = config.initial_bankroll
  shoe.bet_table = calcBetTable(config.initial_bankroll, kelly, config.min_bet, config.bet_multiple)
  data = {
    current_shoe: 'shoe_1',
    shoes: { shoe_1: shoe },
    kelly_system: kelly,
    total_shoes: 0,
    session_config: config,
  }
  save()
  listener?.(getState())
}

export function getSessionConfig(): SessionConfig {
  return data.session_config ?? DEFAULT_SESSION_CONFIG
}

export function newShoe(): void {
  const shoeCount = Object.keys(data.shoes).length
  const key = `shoe_${shoeCount + 1}`
  const fresh = structuredClone(SHOE_DEFAULTS)
  fresh.header.shoe_number = shoeCount + 1
  const bankroll = getState().stats.bankroll
  fresh.stats.bankroll = bankroll
  const cfg = data.session_config ?? DEFAULT_SESSION_CONFIG
  fresh.bet_table = calcBetTable(bankroll, data.kelly_system, cfg.min_bet, cfg.bet_multiple)
  data.shoes[key] = fresh
  data.current_shoe = key
  save()
  listener?.(getState())
}

export function getShoeList(): ShoeList {
  const items = Object.entries(data.shoes).map(([key, shoe]) => ({
    key,
    shoe_number: shoe.header.shoe_number,
    active: shoe.header.active,
    profit: shoe.stats.profit_session,
  }))
  return {
    currentKey: data.current_shoe,
    totalShoes: data.total_shoes ?? 0,
    betShoes: items.length,
    items,
  }
}

export function switchShoe(key: string): void {
  if (!data.shoes[key]) return
  data.current_shoe = key
  save()
  listener?.(getState())
}

export function reloadStore(): void {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Data_File
    if (parsed.shoes && parsed.current_shoe && parsed.shoes[parsed.current_shoe]) {
      data = parsed
      listener?.(getState())
    }
  } catch {}
}

export function getKellySystem(): KellySystem {
  return data.kelly_system ?? 'quarter'
}

export function setKellySystem(system: KellySystem): void {
  data.kelly_system = system
  const shoe = data.shoes[data.current_shoe]
  const cfg = data.session_config ?? DEFAULT_SESSION_CONFIG
  shoe.bet_table = calcBetTable(shoe.stats.bankroll, system, cfg.min_bet, cfg.bet_multiple)
  save()
  listener?.(getState())
}

export function resetShoes(): void {
  const kelly = data.kelly_system ?? 'quarter'
  const cfg = data.session_config ?? DEFAULT_SESSION_CONFIG
  const shoe = structuredClone(SHOE_DEFAULTS)
  shoe.stats.bankroll = cfg.initial_bankroll
  shoe.bet_table = calcBetTable(cfg.initial_bankroll, kelly, cfg.min_bet, cfg.bet_multiple)
  data = { current_shoe: 'shoe_1', shoes: { shoe_1: shoe }, kelly_system: kelly, total_shoes: 0, session_config: cfg }
  save()
  listener?.(getState())
}

export function deleteShoe(key: string): void {
  const keys = Object.keys(data.shoes)
  if (keys.length <= 1) return
  delete data.shoes[key]
  if (data.current_shoe === key) {
    const remaining = Object.keys(data.shoes)
    data.current_shoe = remaining[remaining.length - 1]
  }
  save()
  listener?.(getState())
}

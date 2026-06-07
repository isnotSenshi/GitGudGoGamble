export interface Header {
     shoe_number: number
     active: boolean
}

export interface Card_Distribution {
     positive: number
     zero: number
     negative: number
}

export interface Shoe_State {
     cards_played: number
     decks_remaining: number
     cards_to_cut: number
     card_distribution: Card_Distribution
}

export interface Stats {
     running_count: number
     true_count: number
     bankroll: number
     profit_session: number
}

export interface Recommendation {
     action: boolean
     suggested_amount: number
}

export interface Bet_Table {
     tc_under_3: number
     tc_3: number
     tc_4: number
     tc_5: number
     tc_6: number
}

export interface Last_Bet {
     hand: number
     hand_tc: number
     amount: number
     profit: number
}

export interface App_State {
     header: Header
     shoe_state: Shoe_State
     stats: Stats
     recommendation: Recommendation
     bet_table: Bet_Table
     last_bets: Last_Bet[]
     card_history: number[]
}

export type KellySystem = 'quarter' | 'half' | 'full'

export interface SessionConfig {
     initial_bankroll: number
     bet_multiple: number
     min_bet: number
}

export interface Data_File {
     current_shoe: string
     shoes: Record<string, App_State>
     kelly_system: KellySystem
     total_shoes: number
     session_config: SessionConfig
}

export interface ShoeListItem {
     key: string
     shoe_number: number
     active: boolean
     profit: number
}

export interface ShoeList {
     currentKey: string
     totalShoes: number
     betShoes: number
     items: ShoeListItem[]
}

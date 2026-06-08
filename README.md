# GitGudGoGambling

🃏♠️🃏♥️🃏♦️🃏♣️🃏

Desktop assistant for Hi-Lo card counting on Infinite Blackjack (Evolution Gaming). Tracks the running count in real time, calculates the true count, and recommends bet sizes using a Kelly Criterion-based system.

## Download

![GitHub Downloads](https://img.shields.io/github/downloads/isnotSenshi/GitGudGoGamble/total?style=flat&label=downloads&color=4ade80)
![GitHub release](https://img.shields.io/github/v/release/isnotSenshi/GitGudGoGamble?style=flat&label=version&color=818cf8)

> Requires **Node.js** installed on your machine for the simulation engine.

| File | Description |
|---|---|
| [gitgudgogambling-Setup.exe](https://github.com/isnotSenshi/GitGudGoGamble/releases/latest/download/gitgudgogambling-Setup.exe) | Windows installer (NSIS) — choose install directory |
| [gitgudgogambling-portable.exe](https://github.com/isnotSenshi/GitGudGoGamble/releases/latest/download/gitgudgogambling-portable.exe) | Portable — no install needed, run directly |

Or browse all releases: [github.com/isnotSenshi/GitGudGoGamble/releases](https://github.com/isnotSenshi/GitGudGoGamble/releases)

---

## Tech Stack

- **Electron** — desktop shell
- **React + TypeScript** — UI (esbuild bundler, no Webpack/Vite)
- **Python / Flask** — backend for YOLO card detection and EasyOCR table state reading
- **mss** — screen capture

---

## Getting Started

```bash
npm run dev      # build + watch
npm run build    # one-off build
npm start        # build + launch Electron
```

---

## Features

### Session Setup
Every launch opens a setup screen before the main UI. Configure:
- **Initial bankroll** — starting chip stack
- **Bet multiple** — unit size (5 / 10 / 20 / 50 / 100 / 200)
- **Minimum bet** — floor for any bet
- Live preview of Kelly minimums (¼ / ½ / 1×) updates as you type

Confirming calls `init-session` and resets `data.json` with the new config.

---

### Hi-Lo Count & True Count
- Counts every card dealt (bet hands and non-bet hands alike)
- Running Count (RC) displayed with sign
- True Count (TC) = RC ÷ decks remaining, shown to one decimal
- 8-deck shoe (416 cards), random cut between 190–230 cards

---

### Betting Recommendation
The app shows **BET** or **OBSERVE** based on TC and shoe penetration:

| State | Condition | Amount |
|---|---|---|
| OBSERVE | TC < +3 | — |
| MEASURE | TC ≥ +3, pen ≥ 80% | Min bet (fixed) |
| BET | TC ≥ +4, pen ≥ 75% | Kelly formula |
| BET | TC ≥ +5, pen ≥ 75% | Kelly formula |
| AGGRESSIVE | TC ≥ +6, pen ≥ 65% | Kelly formula |
| AGGRESSIVE | TC > +7 | Kelly formula (no pen check) |

**Kelly formula:**
```
amount = bankroll × (TC − 1) × kelly_multiplier
rounded up to nearest bet_multiple, minimum = min_bet
```

---

### Kelly System Selector
Switch between three risk levels at any time — the bet table recalculates instantly:

| System | Multiplier | Default minimum |
|---|---|---|
| ¼ Kelly | × 0.00125 | 200 |
| ½ Kelly | × 0.0025 | 400 |
| 1× Kelly | × 0.005 | 800 |

---

### Shoe Management
- Shoes are only saved to `data.json` when at least one bet was placed
- `total_shoes` tracks all shoes dealt (bet and non-bet)
- **Shoe picker dropdown** — switch between past shoes; dot color shows profit (green) or loss (red)
- **↺ Reset** — wipes all shoes and returns to 200k bankroll, keeping Kelly setting

---

### Simulation Modes

#### Single Simulate
Runs one full shoe through the betting engine and updates all stats.

#### Auto Simulate
Loops shoes continuously until stopped. Button turns red while active.

#### Live Simulate (card by card)
Replays a shoe card by card with an 80 ms delay per card so you can watch the count evolve in real time. Supports **pause / resume** mid-shoe.

#### Profit Safety Lock
Lock icon + percentage dropdown (5% – 50%). When enabled alongside Auto, stops the loop automatically once the bankroll reaches the target profit percentage above the session baseline.

---

### Stats Bar
Always-visible row at the top of the main view:

| Field | Description |
|---|---|
| Running Count | Raw Hi-Lo count, color-coded positive/negative |
| True Count | RC ÷ decks remaining |
| Bankroll | Current chip stack |
| Session Profit | Net gain/loss since session start |

---

### Shoe Status
Visual progress bar for the current shoe:
- Cards played vs. total (416)
- Cut card marker on the bar
- **Decks left**, **To cut**, **Last hand** stats

---

### Card Distribution
Live breakdown of how many +1 / 0 / −1 cards remain in the shoe.

---

### Card History
Grid of every card seen this shoe, color-coded by Hi-Lo value:
- Green — low cards (+1): 2–6
- Grey — neutral (0): 7–9
- Red — high cards (−1): 10, J, Q, K, A

---

### Last Bets
Scrollable list of every hand played this shoe showing:
- Hand number and TC at the time of the bet
- Bet amount
- Outcome tag: **BJ** / **WN** / **DB** / **PS** / **SR** / **LS**
- Proportional profit bar (scaled to the TC+6 bet size)

---

## Casino Rules (Evolution Infinite Blackjack)

| Rule | Value |
|---|---|
| Decks | 8 (416 cards) |
| Blackjack pays | 3:2 |
| 6-card Charlie | Automatic win |
| Late surrender | ~33% loss (house rule) |
| Insurance | Offered when TC ≥ +3 |
| Dealer stands | Soft 17+ |
| Cut card | 190–230 cards from the bottom |

Strategy used: **Basic Strategy + Illustrious 18** deviations.

---

## Simulation Results (reference)

| Shoes | Bankroll | Profit | System |
|---|---|---|---|
| 500 | 207,194 | +7,194 | Fixed bets, pen 75% |
| ~1,000 | ~240k | +40k | Quarter Kelly |
| ~10,042 | 264,410 | **+64k (+32%)** | Quarter Kelly |

Conclusion: the system converges positively at ~10k shoes. Short runs have high variance.

---

## Simulator Accuracy

**Correctly modelled:**
- Hi-Lo count on every card
- Deal order: p1 → d1 → p2 → d2 (matches real table)
- Basic Strategy + Illustrious 18
- Blackjack 3:2, Charlie rule, late surrender, insurance

**Simplifications (marginal EV impact ~0.05%):**
- Only one split allowed — no re-split, no double after split
- Ace splits: one extra card dealt, then stand

---

Made with love ❤️ by sh1shn

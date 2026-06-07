// simulate_shoe.js
// Simula un zapato completo de blackjack (8 mazos) en una sola pasada.
// Se ejecuta desde main.ts vía execFile('node', [scriptPath]) cuando el usuario presiona "Simular".
// Lee data.json para heredar bankroll, kelly_system y número de zapato.
// Al terminar, escribe el resultado en data.json y en shoe_result.json como backup.

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

// ─── BARAJA ──────────────────────────────────────────────────────────────────
// Representa cartas con su valor numérico:
//   1  = As (hi-lo: -1, valor de mano: 11 o 1)
//   2–9 = valor literal (hi-lo: +1 para 2–6, 0 para 7–9)
//   10 = 10, J, Q, K (hi-lo: -1)
// Total: 8 mazos × 52 cartas = 416 cartas

function createShoe() {
  const shoe = []
  for (let d = 0; d < 8; d++) {
    for (let suit = 0; suit < 4; suit++) {
      for (let rank = 2; rank <= 9; rank++) shoe.push(rank) // 2-9
      shoe.push(10, 10, 10, 10) // 10, J, Q, K representados como 10
      shoe.push(1)              // As representado como 1
    }
  }
  return shoe
}

// Fisher-Yates con crypto.randomInt para aleatoriedad criptográfica real
// (Math.random() no es suficiente para simulaciones serias)
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// ─── HI-LO ───────────────────────────────────────────────────────────────────
// Sistema de conteo Hi-Lo:
//   +1 → cartas bajas (2–6): favorecen al dealer cuando quedan muchas
//    0 → cartas neutras (7–9): no afectan el conteo
//   -1 → cartas altas (10, J, Q, K, A): favorecen al jugador cuando quedan muchas
// Un RC positivo alto = mazo cargado de cartas altas = ventaja del jugador

function hiloValue(card) {
  if (card >= 2 && card <= 6) return 1
  if (card >= 7 && card <= 9) return 0
  return -1  // As (1) y figuras/diez (10)
}

// Calcula el valor total de una mano, contando ases como 11 si no se pasa de 21
function handValue(hand) {
  let total = 0, aces = 0
  for (const c of hand) {
    if (c === 1) { aces++; total += 11 }
    else total += c
  }
  // Convertir ases de 11 a 1 si nos pasamos
  while (total > 21 && aces > 0) { total -= 10; aces-- }
  return total
}

// Una mano es "suave" si tiene un as contando como 11 (no se puede pasar con una carta más)
function isSoft(hand) {
  let total = 0, aces = 0
  for (const c of hand) {
    if (c === 1) { aces++; total += 11 }
    else total += c
  }
  return aces > 0 && total <= 21
}

// ─── REGLAS DE APUESTA ───────────────────────────────────────────────────────
// pen = cards_played / cards_to_cut  (0.0 al inicio del zapato → 1.0 al llegar al corte)
//
// Estrategia CONSERVADORA: exigir mucha penetración antes de apostar.
// Lógica: el TC no es confiable al principio del zapato (muchos mazos sin contar).
// A mayor penetración, más confiable es el TC y más justificado es apostar.
//
// Reglas actuales:
//   TC > 4  → pen >= 0.75  (TC muy alto justifica relajar un poco el umbral)
//   TC <= 4 → pen >= 0.80  (umbral estándar conservador)
//
// Estados:
//   MEDIR   → apuesta mínima fija (TC confirmado pero no explosivo)
//   APOSTAR → Kelly variable según TC y bankroll
//   AGRESIVO → Kelly máximo (TC muy alto = ventaja grande del jugador)
//   null    → solo observar, no apostar

function getBettingState(tc, pen) {
  const threshold = tc > 4 ? 0.75 : 0.80  // TC muy alto: relajamos la exigencia de penetración
  if (tc >= 6 && pen >= threshold) return 'AGRESIVO'
  if (tc >= 5 && pen >= threshold) return 'APOSTAR'
  if (tc >= 4 && pen >= threshold) return 'APOSTAR'
  if (tc >= 3 && pen >= threshold) return 'MEDIR'   // apuesta mínima fija
  return null                                        // TC < +3 → solo observar
}

// Fracciones Kelly para calcular el tamaño de apuesta óptimo:
//   bet = bankroll × (TC - 1) × mult
//   quarter kelly (0.00125): el más conservador, varianza baja
//   half kelly   (0.0025):   balance entre crecimiento y riesgo
//   full kelly   (0.005):    máximo crecimiento teórico, varianza alta
// Siempre se redondea al múltiplo de 200 más cercano y se respeta el mínimo por sistema.
const KELLY_MULT = { quarter: 0.00125, half: 0.0025, full: 0.005 }
// Apuesta mínima por sistema kelly (equivale al TC+3 donde la ventaja empieza)
// Nota: estos valores deberían coincidir con session_config.min_bet del store.
const KELLY_MIN  = { quarter: 200,     half: 400,    full: 800  }

// MEDIR: devuelve el mínimo fijo (apuesta de "tanteo").
// APOSTAR/AGRESIVO: calcula Kelly completo y aplica el piso mínimo.
function calcBet(state, bankroll, tc, kellySystem) {
  const min = KELLY_MIN[kellySystem] ?? 200
  if (state === 'MEDIR') return min
  const mult = KELLY_MULT[kellySystem] ?? KELLY_MULT.quarter
  const raw = bankroll * (tc - 1) * mult
  return Math.max(min, Math.round(raw / 200) * 200)
}

// ─── ESTRATEGIA BÁSICA + ILLUSTRIOUS 18 ──────────────────────────────────────
// Implementa la estrategia básica de blackjack con 8 mazos (dealer planta en soft 17)
// más las desviaciones del Illustrious 18 (las 18 jugadas donde el TC cambia la decisión óptima).
//
// Parámetros:
//   hand      → cartas del jugador
//   dealerUp  → carta visible del dealer (1=As, 10=figura)
//   tc        → True Count actual (para activar desviaciones)
//   opts      → { canDouble, canSplit, canSurrender } según el estado de la mano

function getAction(hand, dealerUp, tc, opts) {
  const { canDouble, canSplit, canSurrender } = opts
  const v = handValue(hand)
  const soft = isSoft(hand)
  const d = dealerUp
  const isPair = hand.length === 2 && hand[0] === hand[1]

  // ── PARES ──────────────────────────────────────────────────────────────────
  if (isPair && canSplit) {
    const p = hand[0]
    if (p === 1 || p === 8) return 'split'   // AA y 88 → siempre dividir
    if (p === 10) {
      // Desviación Illustrious 18: dividir 10s cuando el dealer es débil y el TC es alto
      if (d === 5 && tc >= 5) return 'split'
      if (d === 6 && tc >= 4) return 'split'
      return 'stand'  // en cualquier otro caso, no dividir 10s
    }
    if (p === 9) return [7, 10, 1].includes(d) ? 'stand' : 'split'  // 99 vs 7/10/A → plantarse
    if (p === 7) return d <= 7 ? 'split' : 'hit'
    if (p === 6) return d <= 6 ? 'split' : 'hit'
    if (p === 4) return [5, 6].includes(d) ? 'split' : 'hit'
    if (p === 3 || p === 2) return d <= 7 ? 'split' : 'hit'
    // 55 no divide: cae a la lógica de hard 10
  }

  // ── RENDIRSE (late surrender) ───────────────────────────────────────────────
  // Solo disponible en las 2 primeras cartas. Pierde ~33% en vez del 50% completo.
  if (canSurrender && hand.length === 2) {
    if (v === 16 && [9, 10, 1].includes(d)) return 'surrender'    // 16 vs dealer fuerte
    if (v === 15 && d === 10)               return 'surrender'    // 15 vs 10
    if (v === 15 && d === 1 && tc >= 2)     return 'surrender'    // desviación: 15 vs A con TC>=2
  }

  // ── MANOS SUAVES (tienen un As contando como 11) ────────────────────────────
  if (soft) {
    if (v >= 19) return 'stand'   // soft 19-21: siempre plantarse
    if (v === 18) {
      if ([3, 4, 5, 6].includes(d) && canDouble) return 'double'  // soft 18 vs dealer débil
      if ([9, 10, 1].includes(d)) return 'hit'                    // soft 18 vs dealer fuerte
      return 'stand'
    }
    if (v === 17) return ([3, 4, 5, 6].includes(d) && canDouble) ? 'double' : 'hit'
    if (v === 16 || v === 15) return ([4, 5, 6].includes(d) && canDouble) ? 'double' : 'hit'
    if (v === 14 || v === 13) return ([5, 6].includes(d) && canDouble) ? 'double' : 'hit'
    return 'hit'
  }

  // ── MANOS DURAS ─────────────────────────────────────────────────────────────
  if (v >= 17) return 'stand'
  if (v >= 13) {
    // Desviaciones: plantarse con 16 vs 10 o 9 cuando el TC no es muy negativo
    if (v === 16 && d === 10 && tc >= 0) return 'stand'
    if (v === 16 && d === 9  && tc >= 0) return 'stand'
    return d <= 6 ? 'stand' : 'hit'   // hard 13-16: plantarse vs dealer débil (2-6)
  }
  if (v === 12) {
    if ([4, 5, 6].includes(d)) return 'stand'
    if (d === 3 && tc >= 2) return 'stand'   // desviación: 12 vs 3 con TC>=2
    if (d === 2 && tc >= 3) return 'stand'   // desviación: 12 vs 2 con TC>=3
    return 'hit'
  }
  if (v === 11) {
    if (d === 1 && tc >= 1 && canDouble) return 'double'  // desviación: doblar 11 vs A con TC>=1
    if (d !== 1 && canDouble) return 'double'             // 11 vs cualquier carta no-As: doblar
    return 'hit'
  }
  if (v === 10) {
    if (d === 10 && tc >= 4 && canDouble) return 'double'  // desviación: doblar 10 vs 10 con TC alto
    if ([10, 1].includes(d)) return 'hit'
    return canDouble ? 'double' : 'hit'
  }
  if (v === 9) {
    if ([3, 4, 5, 6].includes(d) && canDouble) return 'double'
    if (d === 2 && tc >= 1 && canDouble) return 'double'   // desviación: doblar 9 vs 2 con TC>=1
    return 'hit'
  }
  return 'hit'
}

// ─── SETUP ───────────────────────────────────────────────────────────────────
// Leer data.json para:
//   - Heredar el bankroll actual (continuidad entre zapatos)
//   - Conocer el número de zapato siguiente
//   - Leer el sistema Kelly configurado por el usuario
//   - Decidir si reutilizar el shoe actual (si está vacío) o crear uno nuevo

const dataPath = path.join(__dirname, '..', 'data.json')
let startingBankroll = 200000
let shoeNumber = 1
let shoeKey = 'shoe_1'
let kellySystem = 'quarter'

if (fs.existsSync(dataPath)) {
  try {
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
    const currentShoe = data.shoes[data.current_shoe]
    if (currentShoe?.stats?.bankroll) startingBankroll = currentShoe.stats.bankroll
    if (data.kelly_system) kellySystem = data.kelly_system
    // Si el zapato actual está vacío (0 cartas, 0 manos) lo reutilizamos en vez de crear uno nuevo
    const isBlank = (currentShoe?.shoe_state?.cards_played === 0) && (currentShoe?.last_bets?.length === 0)
    if (isBlank) {
      shoeNumber = currentShoe.header.shoe_number
      shoeKey = data.current_shoe
    } else {
      shoeNumber = Object.keys(data.shoes).length + 1
      shoeKey = `shoe_${shoeNumber}`
    }
  } catch (_) {}
}

// Crear y mezclar el zapato de 8 mazos (416 cartas)
const shoe = shuffle(createShoe())

// Posición del corte: aleatoria entre 190 y 230 cartas (~46–55% del zapato)
// Refleja la penetración real del casino: dealer corta relativamente temprano
const cutCard = 190 + crypto.randomInt(0, 41)

// Estado mutable del zapato
let pos = 0, rc = 0                     // posición en el zapato y running count
let bankroll = startingBankroll
let profitSession = 0
let handNumber = 0
let lastBets = []                       // historial de manos apostadas (para la UI)
let cardHistory = []                    // historial de cartas contadas (para la UI)
let cardDist = { positive: 0, zero: 0, negative: 0 }  // distribución Hi-Lo
let cutCardReached = false

// Saca la siguiente carta del zapato, actualiza el conteo y el historial
function deal() {
  const c = shoe[pos++]
  const hv = hiloValue(c)
  rc += hv
  if (hv > 0) cardDist.positive++
  else if (hv === 0) cardDist.zero++
  else cardDist.negative++
  cardHistory.push(c)
  if (cardHistory.length > 112) cardHistory.shift()  // límite visual: últimas ~112 cartas
  if (pos >= cutCard) cutCardReached = true
  return c
}

// ─── LOOP PRINCIPAL ───────────────────────────────────────────────────────────
// Juega manos hasta que se llegue al corte o queden menos de 10 cartas.
// En cada mano:
//   1. Calcular TC actual
//   2. Evaluar si se apuesta (getBettingState)
//   3. Repartir 4 cartas iniciales (siempre, para mantener el conteo real)
//   4. Si no hay que apostar → skip (continue)
//   5. Si hay que apostar → jugar la mano completa con estrategia básica

while (!cutCardReached && pos + 10 < 416) {
  handNumber++
  const decksLeft = (416 - pos) / 52
  const tc        = Math.round((rc / decksLeft) * 10) / 10
  const pen       = pos / cutCard   // 0.0 = inicio del zapato, 1.0 = en el corte
  const state     = getBettingState(tc, pen)
  const shouldBet = state !== null

  // Repartir cartas iniciales: jugador-dealer-jugador-dealer
  const p1 = deal(), d1 = deal(), p2 = deal(), d2 = deal()
  const playerHand = [p1, p2]
  const dealerHand = [d1, d2]

  // Sin condiciones de apuesta: solo seguimos contando (las cartas ya se repartieron)
  if (!shouldBet) continue

  const bet  = Math.min(calcBet(state, bankroll, tc, kellySystem), bankroll)
  const pBJ  = handValue(playerHand) === 21
  const dBJ  = handValue(dealerHand) === 21
  let profit = 0

  // ── SEGURO ────────────────────────────────────────────────────────────────
  // Tomar seguro es +EV cuando TC >= 3 (probabilidad de 10 en el hoyo > 1/3)
  let insuranceProfit = 0
  if (d1 === 1 && tc >= 3) {
    const insuranceBet = Math.round(bet / 2)
    insuranceProfit = dBJ ? insuranceBet * 2 : -insuranceBet
  }

  // ── BLACKJACK INMEDIATO ────────────────────────────────────────────────────
  if (pBJ || dBJ) {
    if (pBJ && dBJ)  profit = insuranceProfit          // empate (push)
    else if (pBJ)    profit = Math.floor(bet * 1.5) + insuranceProfit  // BJ paga 3:2
    else             profit = -bet + insuranceProfit   // dealer BJ → perdemos apuesta
    insuranceProfit = 0
  } else {
    // ── JUGAR LA MANO ─────────────────────────────────────────────────────────
    let hand = [...playerHand]
    let totalBet = bet
    let done = false, busted = false, sixCard = false, surrendered = false
    // Opciones disponibles al inicio de la mano (se desactivan según las jugadas)
    const opts = { canDouble: true, canSplit: true, canSurrender: true }

    while (!done) {
      const act = getAction(hand, d1, tc, opts)

      if (act === 'stand') { done = true; break }

      if (act === 'surrender') {
        profit = -Math.round(bet / 3)  // late surrender: perdemos ~33% en vez del 50%
        surrendered = true; done = true; break
      }

      if (act === 'split') {
        // Split simplificado: una sola división, sin doblar post-split ni re-split
        const sc = hand[0]
        hand = [sc, deal()]
        opts.canSplit = false; opts.canDouble = false; opts.canSurrender = false
        if (sc === 1) { done = true; break }  // Ases divididos: solo una carta cada uno
        continue
      }

      if (act === 'double') {
        totalBet = bet * 2   // duplicar la apuesta
        hand.push(deal())    // solo una carta más
        done = true; break
      }

      // Hit: tomar una carta
      hand.push(deal())
      opts.canDouble = false; opts.canSurrender = false; opts.canSplit = false
      const v = handValue(hand)
      if (v > 21) { busted = true; done = true; break }
      if (hand.length >= 6) { sixCard = true; done = true; break }  // regla Charlie 6 cartas → ganamos
    }

    if (!surrendered) {
      if (busted) {
        profit = -totalBet   // nos pasamos → perdemos
      } else if (sixCard) {
        profit = totalBet    // Charlie: 6 cartas sin pasarse → ganamos automáticamente
      } else {
        // Dealer completa su mano (planta en 17+ o soft 17)
        while (handValue(dealerHand) < 17) dealerHand.push(deal())
        const pv = handValue(hand)
        const dv = handValue(dealerHand)
        if (dv > 21 || pv > dv) profit = totalBet   // dealer bust o ganamos
        else if (pv === dv)     profit = 0           // push
        else                    profit = -totalBet   // dealer gana
      }
    }
  }

  // Contabilizar resultado
  profit += insuranceProfit
  bankroll      += profit
  profitSession += profit
  lastBets.push({ hand: handNumber, hand_tc: tc, hand_pen: Math.round(pen * 100), amount: bet, profit })
}

// ─── OUTPUT ───────────────────────────────────────────────────────────────────
// Calcular estado final del zapato para enviarlo a la UI

const finalDecksLeft = (416 - pos) / 52
const finalTC        = parseFloat((rc / finalDecksLeft).toFixed(1))
const finalPen       = pos / cutCard
const finalState     = getBettingState(finalTC, finalPen)
const action         = finalState !== null

const newShoeKey = shoeKey
const newShoe = {
  header: { shoe_number: shoeNumber, active: false },
  shoe_state: {
    cards_played: pos,
    decks_remaining: parseFloat(finalDecksLeft.toFixed(2)),
    cards_to_cut: cutCard,
    card_distribution: cardDist,
  },
  stats: {
    running_count: rc,
    true_count: finalTC,
    bankroll,
    profit_session: profitSession,
  },
  recommendation: {
    action,
    suggested_amount: action ? Math.min(calcBet(finalState, bankroll, finalTC, kellySystem), bankroll) : 0,
  },
  // Tabla de apuestas para la UI (muestra cuánto apostar según TC)
  bet_table: {
    tc_under_3: 0,
    tc_3: calcBet('MEDIR',    bankroll, 3, kellySystem),
    tc_4: calcBet('APOSTAR',  bankroll, 4, kellySystem),
    tc_5: calcBet('APOSTAR',  bankroll, 5, kellySystem),
    tc_6: calcBet('AGRESIVO', bankroll, 6, kellySystem),
  },
  last_bets: lastBets,
  card_history: cardHistory,
}

// Persistir en data.json:
// - Siempre incrementa total_shoes (contador de zapatos simulados)
// - Solo guarda el shoe si hubo al menos una mano apostada
//   (zapatos sin apuestas no aportan info útil al historial)
if (fs.existsSync(dataPath)) {
  try {
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
    data.total_shoes = (data.total_shoes || 0) + 1
    if (lastBets.length > 0) {
      data.shoes[newShoeKey] = newShoe
      data.current_shoe = newShoeKey
      console.log(`✓ data.json actualizado → ${newShoeKey}`)
    }
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2))
  } catch (e) {
    console.error('Error actualizando data.json:', e.message)
  }
}

// Backup independiente del resultado (útil para debug)
fs.writeFileSync('shoe_result.json', JSON.stringify(newShoe, null, 2))

// Append a sim_log.json cada 100 zapatos para tracking de largo plazo
if (shoeNumber % 100 === 0) {
  const simLogPath = path.join(__dirname, '..', 'sim_log.json')
  try {
    let simLog = []
    if (fs.existsSync(simLogPath)) simLog = JSON.parse(fs.readFileSync(simLogPath, 'utf-8'))
    simLog.push({ shoes: shoeNumber, bankroll })
    fs.writeFileSync(simLogPath, JSON.stringify(simLog, null, 2))
  } catch (e) {
    console.error('sim_log.json error:', e.message)
  }
}

const bettedHands  = lastBets.length
const watchedHands = handNumber - bettedHands
console.log(`Zapato #${shoeNumber} | Corte: ${cutCard} | Cartas: ${pos}`)
console.log(`Manos vistas: ${handNumber} | Apostadas: ${bettedHands} | Observadas: ${watchedHands}`)
console.log(`RC: ${rc} | TC final: ${finalTC} | Estado: ${finalState ?? 'OBSERVAR'}`)
console.log(`Bankroll: ${bankroll.toLocaleString()} | Profit: ${profitSession >= 0 ? '+' : ''}${profitSession.toLocaleString()}`)

// Line scoring.
//
// Each of the 5 rows and 5 columns is a 5-card poker hand. Point values follow
// full-pay Joker Poker ratios, with the very top pulled in so a single premium
// line can't dominate a 10-line board:
//
//   Royal Flush (natural)    400      Full House        35
//   Five of a Kind (natural) 300      Flush             25
//   Five of a Kind (wild)    200      Straight          15
//   Royal Flush (wild)       160      Three of a Kind   10
//   Straight Flush           120      Two Pair           5
//   Four of a Kind            80      Pair               5
//                                     High Card          0
//                                     Unfinished line  -25
//
// "Natural" means the line contains no joker; "wild" means it uses at least one.
//
// Wilds:
//   * Joker  — fully wild; can stand in for any rank and suit.
//   * Blank  — fills a hole so the line isn't "unfinished", but disables any
//     hand needing a five-card combination (Five of a Kind, Royal/Straight
//     Flush, Full House, Flush, Straight). Rank-only hands up to Four of a Kind
//     still score.

import type { Cell } from './board'
import type { Square } from './cards'

export type HandCategory =
  | 'natural-royal-flush'
  | 'natural-five-of-a-kind'
  | 'wild-five-of-a-kind'
  | 'wild-royal-flush'
  | 'straight-flush'
  | 'four-of-a-kind'
  | 'full-house'
  | 'flush'
  | 'straight'
  | 'three-of-a-kind'
  | 'two-pair'
  | 'pair'
  | 'high-card'
  | 'unfinished'

// Full-pay Joker Poker ratios, with the very top pulled in so a single premium
// line can't run away with a 10-line board. "Natural" = no joker in the line;
// "wild" = the hand uses at least one joker. (A natural five-of-a-kind is only
// possible because our deck contains each card twice — real Joker Poker can't
// make one.)
export const HAND_VALUES: Record<HandCategory, number> = {
  'natural-royal-flush': 400,
  'natural-five-of-a-kind': 300,
  'wild-five-of-a-kind': 200,
  'wild-royal-flush': 160,
  'straight-flush': 120,
  'four-of-a-kind': 80,
  'full-house': 35,
  flush: 25,
  straight: 15,
  'three-of-a-kind': 10,
  'two-pair': 5,
  pair: 5,
  'high-card': 0,
  unfinished: -25,
}

export const HAND_LABELS: Record<HandCategory, string> = {
  'natural-royal-flush': 'Royal Flush (natural)',
  'natural-five-of-a-kind': 'Five of a Kind (natural)',
  'wild-five-of-a-kind': 'Five of a Kind (wild)',
  'wild-royal-flush': 'Royal Flush (wild)',
  'straight-flush': 'Straight Flush',
  'four-of-a-kind': 'Four of a Kind',
  'full-house': 'Full House',
  flush: 'Flush',
  straight: 'Straight',
  'three-of-a-kind': 'Three of a Kind',
  'two-pair': 'Two Pair',
  pair: 'Pair',
  'high-card': 'High Card',
  unfinished: 'Unfinished',
}

export interface LineScore {
  category: HandCategory
  points: number
}

// The ten straight windows (Ace can be high or low).
const STRAIGHT_WINDOWS: Set<number>[] = (() => {
  const windows: Set<number>[] = [new Set([14, 2, 3, 4, 5])]
  for (let start = 2; start <= 10; start++) {
    windows.push(new Set([start, start + 1, start + 2, start + 3, start + 4]))
  }
  return windows
})()
const ROYAL_WINDOW = new Set([10, 11, 12, 13, 14])

interface LineParts {
  cards: { rank: number; suit: string }[]
  jokers: number
  blanks: number
}

function partition(cells: Square[]): LineParts {
  const parts: LineParts = { cards: [], jokers: 0, blanks: 0 }
  for (const sq of cells) {
    if (sq.kind === 'card') parts.cards.push({ rank: sq.card.rank, suit: sq.card.suit })
    else if (sq.kind === 'joker') parts.jokers += 1
    else parts.blanks += 1
  }
  return parts
}

// Real-card rank counts, sorted descending.
function rankCountsDesc(cards: LineParts['cards']): number[] {
  const counts = new Map<number, number>()
  for (const c of cards) counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1)
  return [...counts.values()].sort((a, b) => b - a)
}

function distinctRanks(cards: LineParts['cards']): Set<number> {
  return new Set(cards.map((c) => c.rank))
}

function isFlush(parts: LineParts): boolean {
  // All real cards share a suit (jokers fill the rest).
  if (parts.cards.length === 0) return true
  const suit = parts.cards[0].suit
  return parts.cards.every((c) => c.suit === suit)
}

// A straight needs 5 distinct consecutive ranks; jokers fill gaps.
function straightWindow(parts: LineParts): Set<number> | null {
  const ranks = parts.cards.map((c) => c.rank)
  if (new Set(ranks).size !== ranks.length) return null // duplicate rank -> no straight
  const R = new Set(ranks)
  for (const win of STRAIGHT_WINDOWS) {
    let subset = true
    for (const r of R) {
      if (!win.has(r)) {
        subset = false
        break
      }
    }
    if (subset) return win
  }
  return null
}

// Two pairs feasibility given real counts and jokers.
function canTwoPair(counts: number[], jokers: number): boolean {
  const naturalPairs = counts.filter((c) => c >= 2).length
  const singles = counts.filter((c) => c === 1).length
  const upgraded = Math.min(singles, jokers)
  let pairs = naturalPairs + upgraded
  const leftover = jokers - upgraded
  pairs += Math.floor(leftover / 2)
  return pairs >= 2
}

// Best hand for a fully filled line (no blanks). Jokers are wild. Categories
// are tested in descending point order; "natural" hands use no joker. Royal and
// five-of-a-kind are mutually exclusive with each other and with straight flush,
// so this ordering yields the highest-scoring category.
function evaluateFull(parts: LineParts): HandCategory {
  const counts = rankCountsDesc(parts.cards)
  const top = counts[0] ?? 0
  const second = counts[1] ?? 0
  const j = parts.jokers
  const distinct = distinctRanks(parts.cards)
  const flush = isFlush(parts)
  const window = straightWindow(parts)
  const isRoyalShape = window !== null && [...distinct].every((r) => ROYAL_WINDOW.has(r))

  // Natural royal (no joker) — 400
  if (flush && isRoyalShape && j === 0) return 'natural-royal-flush'
  // Natural five of a kind — five same rank, no joker — 300
  if (top >= 5) return 'natural-five-of-a-kind'
  // Wild five of a kind — 200
  if (top + j >= 5) return 'wild-five-of-a-kind'
  // Wild royal (joker present) — 160
  if (flush && isRoyalShape) return 'wild-royal-flush'
  // Straight flush (natural or wild pay the same) — 120
  if (flush && window !== null) return 'straight-flush'
  // Four of a kind — 80
  if (top + j >= 4) return 'four-of-a-kind'

  // Full house: a triple and a pair (distinct ranks), jokers filling deficits.
  if (distinct.size <= 2) {
    const deficit = Math.max(0, 3 - top) + Math.max(0, 2 - second)
    if (j >= deficit) return 'full-house'
  }

  if (flush) return 'flush'
  if (window !== null) return 'straight'
  if (top + j >= 3) return 'three-of-a-kind'
  if (canTwoPair(counts, j)) return 'two-pair'
  if (top + j >= 2) return 'pair'
  return 'high-card'
}

// Best hand for a line containing at least one blank. Only rank-only hands up
// to Four of a Kind are permitted.
function evaluateBlanked(parts: LineParts): HandCategory {
  const counts = rankCountsDesc(parts.cards)
  const top = counts[0] ?? 0
  const j = parts.jokers
  if (top + j >= 4) return 'four-of-a-kind'
  if (top + j >= 3) return 'three-of-a-kind'
  if (canTwoPair(counts, j)) return 'two-pair'
  if (top + j >= 2) return 'pair'
  return 'high-card'
}

// Score one line of 5 cells. A hole (empty cell) makes the line unfinished.
export function scoreLine(cells: Cell[]): LineScore {
  if (cells.some((c) => c === null)) {
    return { category: 'unfinished', points: HAND_VALUES.unfinished }
  }
  const squares = cells as Square[]
  const parts = partition(squares)
  const category = parts.blanks > 0 ? evaluateBlanked(parts) : evaluateFull(parts)
  return { category, points: HAND_VALUES[category] }
}

export interface BoardScore {
  rows: LineScore[]
  cols: LineScore[]
  total: number
}

export function scoreBoard(grid: Cell[][]): BoardScore {
  const size = grid.length
  const rows: LineScore[] = grid.map((row) => scoreLine(row))
  const cols: LineScore[] = []
  for (let c = 0; c < size; c++) {
    const line: Cell[] = []
    for (let r = 0; r < size; r++) line.push(grid[r][c])
    cols.push(scoreLine(line))
  }
  const total =
    rows.reduce((s, l) => s + l.points, 0) + cols.reduce((s, l) => s + l.points, 0)
  return { rows, cols, total }
}

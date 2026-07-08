// Card model shared by tiles, the board, and scoring.

export type Suit = 'C' | 'D' | 'H' | 'S'
export const SUITS: Suit[] = ['C', 'D', 'H', 'S']

// Ranks as numbers 2..14 (11=J, 12=Q, 13=K, 14=A). Numeric ranks make
// straight detection and comparisons straightforward.
export type Rank = number
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]

export interface Card {
  rank: Rank
  suit: Suit
}

// A single square on the board or on a tile. Tiles only ever carry `card`
// or `joker` squares; `blank` squares come from the purchasable blank tile.
export type Square =
  | { kind: 'card'; card: Card }
  | { kind: 'joker' }
  | { kind: 'blank' }

export function card(rank: Rank, suit: Suit): Square {
  return { kind: 'card', card: { rank, suit } }
}

export const JOKER: Square = { kind: 'joker' }
export const BLANK: Square = { kind: 'blank' }

const RANK_LABEL: Record<number, string> = {
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
}

export function rankLabel(rank: Rank): string {
  return RANK_LABEL[rank] ?? String(rank)
}

const SUIT_SYMBOL: Record<Suit, string> = {
  C: '♣', // ♣
  D: '♦', // ♦
  H: '♥', // ♥
  S: '♠', // ♠
}

export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOL[suit]
}

// Four-color deck: each suit gets its own color for readability.
// clubs → green, diamonds → blue, hearts → red, spades → black.
const SUIT_CLASS: Record<Suit, string> = {
  C: 'suit-c',
  D: 'suit-d',
  H: 'suit-h',
  S: 'suit-s',
}

export function suitColorClass(suit: Suit): string {
  return SUIT_CLASS[suit]
}

export function squareLabel(sq: Square): string {
  switch (sq.kind) {
    case 'card':
      return rankLabel(sq.card.rank) + suitSymbol(sq.card.suit)
    case 'joker':
      return 'JKR'
    case 'blank':
      return '—'
  }
}

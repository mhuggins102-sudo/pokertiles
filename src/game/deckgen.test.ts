import { describe, it, expect } from 'vitest'
import { generateDeck, EASY_DECK, HARD_DECK } from './deckgen'
import { RANKS, SUITS } from './cards'
import type { Tile } from './tiles'

function squareCount(deck: Tile[]): number {
  return deck.reduce((n, t) => n + t.values.length, 0)
}

function cardTally(deck: Tile[]): Map<string, number> {
  const tally = new Map<string, number>()
  for (const t of deck) {
    for (const v of t.values) {
      if (v.kind === 'card') {
        const key = `${v.card.rank}${v.card.suit}`
        tally.set(key, (tally.get(key) ?? 0) + 1)
      }
    }
  }
  return tally
}

function jokerCount(deck: Tile[]): number {
  return deck.reduce(
    (n, t) => n + t.values.filter((v) => v.kind === 'joker').length,
    0
  )
}

function noDuplicateRankPerTile(deck: Tile[]): boolean {
  return deck.every((t) => {
    const ranks = t.values.filter((v) => v.kind === 'card').map((v) => (v as any).card.rank)
    return new Set(ranks).size === ranks.length
  })
}

function sizeDistribution(deck: Tile[]): Record<number, number> {
  const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 }
  for (const t of deck) dist[t.size] += 1
  return dist
}

describe('generateDeck (easy)', () => {
  // A handful of seeds to make sure the constraint solver is robust.
  const seeds = [1, 2, 42, 1234, 99999, 7, 8, 9]

  it.each(seeds)('seed %i produces a valid 105-square deck', (seed) => {
    const deck = generateDeck(seed, EASY_DECK)
    expect(deck).toHaveLength(48) // 19 + 10 + 10 + 9
    expect(squareCount(deck)).toBe(105)
    expect(jokerCount(deck)).toBe(1)
    expect(sizeDistribution(deck)).toEqual({ 1: 19, 2: 10, 3: 10, 4: 9 })
    expect(noDuplicateRankPerTile(deck)).toBe(true)

    const tally = cardTally(deck)
    expect(tally.size).toBe(52)
    for (const rank of RANKS) {
      for (const suit of SUITS) {
        expect(tally.get(`${rank}${suit}`)).toBe(2)
      }
    }
  })
})

describe('generateDeck (hard)', () => {
  const seeds = [1, 2, 42, 1234, 99999, 7, 8, 9]

  it.each(seeds)('seed %i produces a valid 104-square deck', (seed) => {
    const deck = generateDeck(seed, HARD_DECK)
    expect(deck).toHaveLength(47) // 18 + 10 + 10 + 9
    expect(squareCount(deck)).toBe(104)
    expect(jokerCount(deck)).toBe(0)
    expect(sizeDistribution(deck)).toEqual({ 1: 18, 2: 10, 3: 10, 4: 9 })
    expect(noDuplicateRankPerTile(deck)).toBe(true)

    const tally = cardTally(deck)
    expect(tally.size).toBe(52)
    for (const rank of RANKS) {
      for (const suit of SUITS) {
        expect(tally.get(`${rank}${suit}`)).toBe(2)
      }
    }
  })
})

describe('shape restrictions', () => {
  const seeds = [1, 2, 42, 1234, 7]

  it.each(seeds)('seed %i uses only bent 3/4-square shapes', (seed) => {
    for (const config of [EASY_DECK, HARD_DECK]) {
      const deck = generateDeck(seed, config)
      for (const t of deck) {
        if (t.size === 3) expect(t.shape).toBe('L3') // no straight I3
        if (t.size === 4) expect(['T4', 'S4', 'L4']).toContain(t.shape) // no I4/O4
      }
    }
  })
})

describe('determinism', () => {
  it('same seed yields identical decks', () => {
    const a = generateDeck(555, EASY_DECK)
    const b = generateDeck(555, EASY_DECK)
    expect(JSON.stringify(a.map((t) => ({ s: t.shape, v: t.values })))).toBe(
      JSON.stringify(b.map((t) => ({ s: t.shape, v: t.values })))
    )
  })
})

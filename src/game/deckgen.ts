// Deck generation.
//
// A game deck is 36 tiles. Every one of the 52 standard cards appears exactly
// twice across the deck (104 card-squares). In easy mode one extra square is a
// joker (105 squares total, distributed 12×2 + 15×3 + 9×4). In hard mode there
// is no joker (104 squares, 12×2 + 16×3 + 8×4).
//
// Hard constraint: a rank never appears more than once on the same tile.
//
// We model the card placement as a bipartite degree-sequence realization:
// tiles have degree = (card capacity), each of the 13 ranks has degree 8
// (4 suits × 2 copies). Connecting each rank to the highest-remaining-capacity
// tiles (Havel–Hakimi style) realizes the graph; suits are then handed out.

import { RANKS, SUITS, JOKER, type Square, card } from './cards'
import { SHAPES_BY_SIZE, type ShapeName, type Tile } from './tiles'
import { makeRng, randInt, shuffle, type Rng } from './rng'

export interface DeckConfig {
  // Number of tiles of each size (1–4).
  sizeCounts: { 1: number; 2: number; 3: number; 4: number }
  // Whether a single joker square is mixed into the deck.
  joker: boolean
}

export const EASY_DECK: DeckConfig = {
  sizeCounts: { 1: 19, 2: 10, 3: 10, 4: 9 }, // 19 + 20 + 30 + 36 = 105 squares
  joker: true,
}

export const HARD_DECK: DeckConfig = {
  sizeCounts: { 1: 18, 2: 10, 3: 10, 4: 9 }, // 18 + 20 + 30 + 36 = 104 squares
  joker: false,
}

interface WorkTile {
  size: number
  cardCapacity: number // squares still to be filled with cards
  ranks: Set<number> // ranks already assigned (for distinctness)
  hasJoker: boolean
  // rank -> list of suit squares assigned to this tile
  cards: Square[]
}

// Assign each rank's 8 instances to 8 distinct tiles, greedily choosing the
// tiles with the most remaining capacity. Returns false if it dead-ends.
function assignRanks(tiles: WorkTile[], rng: Rng): boolean {
  // Process ranks in random order for variety.
  const rankOrder = shuffle([...RANKS], rng)

  for (const rank of rankOrder) {
    // Candidate tiles: capacity remaining and don't already hold this rank.
    const candidates = tiles
      .map((t, i) => ({ i, cap: t.cardCapacity }))
      .filter((x) => x.cap > 0 && !tiles[x.i].ranks.has(rank))

    if (candidates.length < 8) return false

    // Sort by remaining capacity desc, random tie-break.
    candidates.sort((a, b) => b.cap - a.cap || (rng() < 0.5 ? -1 : 1))
    const chosen = candidates.slice(0, 8)

    // Hand out this rank's 8 instances: two of each suit.
    const suitBag: string[] = []
    for (const s of SUITS) {
      suitBag.push(s, s)
    }
    shuffle(suitBag, rng)

    chosen.forEach((cand, k) => {
      const t = tiles[cand.i]
      t.ranks.add(rank)
      t.cardCapacity -= 1
      t.cards.push(card(rank, suitBag[k] as (typeof SUITS)[number]))
    })
  }

  // Every tile must be exactly full.
  return tiles.every((t) => t.cardCapacity === 0)
}

function buildWorkTiles(config: DeckConfig, rng: Rng): WorkTile[] {
  const tiles: WorkTile[] = []
  for (const sizeStr of Object.keys(config.sizeCounts)) {
    const size = Number(sizeStr) as 1 | 2 | 3 | 4
    for (let i = 0; i < config.sizeCounts[size]; i++) {
      tiles.push({ size, cardCapacity: size, ranks: new Set(), hasJoker: false, cards: [] })
    }
  }

  // Reserve one square for the joker by lowering a random tile's card capacity.
  if (config.joker) {
    const idx = randInt(rng, tiles.length)
    tiles[idx].cardCapacity -= 1
    tiles[idx].hasJoker = true
  }

  return tiles
}

let nextTileId = 1

function finalizeTiles(work: WorkTile[], rng: Rng): Tile[] {
  return work.map((wt) => {
    const values: Square[] = [...wt.cards]
    if (wt.hasJoker) values.push(JOKER)
    shuffle(values, rng) // scatter cards (and joker) across the shape's cells

    const shapeOptions: ShapeName[] = SHAPES_BY_SIZE[wt.size]
    const shape = shapeOptions[randInt(rng, shapeOptions.length)]

    return { id: nextTileId++, size: wt.size, shape, values }
  })
}

// Generate a full deck (draw order shuffled). Retries the constraint solve on
// the rare dead-end.
export function generateDeck(seed: number, config: DeckConfig): Tile[] {
  const rng = makeRng(seed)
  for (let attempt = 0; attempt < 200; attempt++) {
    const work = buildWorkTiles(config, rng)
    if (assignRanks(work, rng)) {
      const tiles = finalizeTiles(work, rng)
      return shuffle(tiles, rng)
    }
  }
  throw new Error('deck generation failed after 200 attempts')
}

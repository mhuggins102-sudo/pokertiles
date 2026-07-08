// A simple headless auto-player, used both for termination tests and for
// eyeballing the economy across many seeds.

import { legalPlacementsForTile } from './board'
import {
  finalScore,
  newGame,
  placeBeltTile,
  type GameState,
  type Mode,
} from './engine'

export interface SimResult {
  seed: number
  mode: Mode
  score: number
  target: number
  metTarget: boolean
  filled: number
  placements: number
  chipsLeft: number
}

// Greedy baseline strategy: always take the free (rightmost) tile and drop it
// at its first legal placement. No spending, no cleverness — a floor for scores.
export function simulateGreedy(mode: Mode, seed: number): SimResult {
  let state: GameState = newGame(mode, seed)
  let guard = 0
  while (!state.gameOver && guard++ < 200) {
    const idx = pickPlaceableFreeSlot(state)
    if (idx === -1) break
    const tile = state.belt[idx]!
    const placements = legalPlacementsForTile(state.grid, tile)
    if (placements.length === 0) break
    state = placeBeltTile(state, idx, placements[0])
  }
  const score = finalScore(state)
  const filled = state.grid.flat().filter((c) => c !== null).length
  return {
    seed,
    mode,
    score: score.total,
    target: state.target,
    metTarget: score.total >= state.target,
    filled,
    placements: state.placements,
    chipsLeft: state.chips,
  }
}

// Prefer the cheapest placeable belt tile (starting from the free slot).
function pickPlaceableFreeSlot(state: GameState): number {
  for (let i = state.belt.length - 1; i >= 0; i--) {
    const tile = state.belt[i]
    if (!tile) continue
    if (legalPlacementsForTile(state.grid, tile).length > 0) return i
  }
  return -1
}

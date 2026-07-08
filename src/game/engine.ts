// Game engine: economy, conveyor belt, turn actions, and termination.
//
// A "turn" is loosely structured: the player may take any number of optional
// pre-actions (refresh the belt, buy+place a blank, buy+place a joker) and then
// the mandatory main action — buy+place one belt tile, which slides the belt.
// Because every action is atomic and self-contained, we don't track explicit
// turn boundaries; the belt only advances on a belt purchase.

import {
  applyPlacement,
  canPlace,
  emptyGrid,
  isBoardFull,
  singleHasLegalPlacement,
  tileHasLegalPlacement,
  type Grid,
  type Placement,
} from './board'
import { BLANK, JOKER, type Square } from './cards'
import { EASY_DECK, HARD_DECK, generateDeck, type DeckConfig } from './deckgen'
import { scoreBoard, type BoardScore } from './scoring'
import type { Tile } from './tiles'

export type Mode = 'easy' | 'hard'

export const STARTING_CHIPS = 20
export const REFRESH_COST = 2
export const BLANK_COST = 2
export const JOKER_COST = 5
export const BELT_SIZE = 4

// Belt slot costs, left → right. The rightmost slot is always free.
export const BELT_COSTS = [2, 1, 1, 0]

export interface ModeConfig {
  target: number
  joker: boolean
  deck: DeckConfig
}

// Targets are provisional — retuned for the Joker-Poker "top capped" table
// (mid-tier hands are worth roughly half the old values). Adjust after play.
export const MODES: Record<Mode, ModeConfig> = {
  easy: { target: 150, joker: true, deck: EASY_DECK },
  hard: { target: 200, joker: false, deck: HARD_DECK },
}

// Belt index 0 is leftmost (cost 2); index 3 is rightmost (cost 0 / free).
export function beltCost(index: number): number {
  return BELT_COSTS[index]
}

export interface GameState {
  mode: Mode
  seed: number
  target: number
  chips: number
  grid: Grid
  belt: (Tile | null)[]
  drawPile: Tile[]
  gameOver: boolean
  placements: number
  discarded: number
}

function draw(drawPile: Tile[]): { tile: Tile | null; rest: Tile[] } {
  if (drawPile.length === 0) return { tile: null, rest: drawPile }
  return { tile: drawPile[0], rest: drawPile.slice(1) }
}

// Is there any action the player can take that places a tile? If not (and the
// board isn't full), the game is over.
function hasAnyMove(state: GameState): boolean {
  if (isBoardFull(state.grid)) return false
  // A single 1×1 cell must be placeable for ANY tile to be placeable.
  const canPlaceSingle = singleHasLegalPlacement(state.grid)
  if (!canPlaceSingle) return false

  // Affordable belt tile with a legal placement.
  for (let i = 0; i < state.belt.length; i++) {
    const tile = state.belt[i]
    if (tile && beltCost(i) <= state.chips && tileHasLegalPlacement(state.grid, tile)) {
      return true
    }
  }
  // Blank (2) or joker (5) — 1×1, so canPlaceSingle already confirms a spot.
  if (state.chips >= BLANK_COST) return true
  // Refresh could yield a placeable tile, but only worth it if a cell is open.
  if (state.chips >= REFRESH_COST && state.drawPile.length > 0) return true
  return false
}

function withGameOverCheck(state: GameState): GameState {
  return { ...state, gameOver: !hasAnyMove(state) }
}

export function newGame(mode: Mode, seed: number): GameState {
  const config = MODES[mode]
  const deck = generateDeck(seed, config.deck)
  const belt: (Tile | null)[] = deck.slice(0, BELT_SIZE)
  const drawPile = deck.slice(BELT_SIZE)
  const base: GameState = {
    mode,
    seed,
    target: config.target,
    chips: STARTING_CHIPS,
    grid: emptyGrid(),
    belt,
    drawPile,
    gameOver: false,
    placements: 0,
    discarded: 0,
  }
  return withGameOverCheck(base)
}

export function canRefresh(state: GameState): boolean {
  return !state.gameOver && state.chips >= REFRESH_COST
}

// Discard the entire belt (out of the game) and draw four fresh tiles.
export function refresh(state: GameState): GameState {
  if (!canRefresh(state)) throw new Error('cannot refresh')
  let pile = state.drawPile
  const discardedCount = state.belt.filter((t) => t !== null).length
  const belt: (Tile | null)[] = []
  for (let i = 0; i < BELT_SIZE; i++) {
    const { tile, rest } = draw(pile)
    pile = rest
    belt.push(tile)
  }
  return withGameOverCheck({
    ...state,
    chips: state.chips - REFRESH_COST,
    belt,
    drawPile: pile,
    discarded: state.discarded + discardedCount,
  })
}

// Buy and place a belt tile. `placement` is the absolute cells the caller has
// already oriented/translated; we validate legality and affordability here.
export function placeBeltTile(
  state: GameState,
  index: number,
  placement: Placement
): GameState {
  if (state.gameOver) throw new Error('game is over')
  const tile = state.belt[index]
  if (!tile) throw new Error('no tile at belt slot')
  const cost = beltCost(index)
  if (cost > state.chips) throw new Error('not enough chips')
  if (!canPlace(state.grid, placement.cells)) throw new Error('illegal placement')

  const grid = applyPlacement(state.grid, placement)

  // Slide: tiles left of the purchased slot shift right; a new tile enters at
  // the leftmost (cost-2) slot. Tiles to the right keep their cheaper prices.
  const { tile: incoming, rest } = draw(state.drawPile)
  const belt: (Tile | null)[] = new Array(BELT_SIZE).fill(null)
  for (let j = index + 1; j < BELT_SIZE; j++) belt[j] = state.belt[j]
  for (let j = 1; j <= index; j++) belt[j] = state.belt[j - 1]
  belt[0] = incoming

  return withGameOverCheck({
    ...state,
    chips: state.chips - cost,
    grid,
    belt,
    drawPile: rest,
    placements: state.placements + 1,
  })
}

// Buy and place a 1×1 blank or joker.
export function placeSingle(
  state: GameState,
  kind: 'blank' | 'joker',
  placement: Placement
): GameState {
  if (state.gameOver) throw new Error('game is over')
  const cost = kind === 'blank' ? BLANK_COST : JOKER_COST
  if (cost > state.chips) throw new Error('not enough chips')
  if (placement.cells.length !== 1) throw new Error('single placement must be one cell')
  const value: Square = kind === 'blank' ? BLANK : JOKER
  const cell = placement.cells[0]
  const cells = [{ r: cell.r, c: cell.c, value }]
  if (!canPlace(state.grid, cells)) throw new Error('illegal placement')

  const grid = applyPlacement(state.grid, { cells })
  return withGameOverCheck({
    ...state,
    chips: state.chips - cost,
    grid,
    placements: state.placements + 1,
  })
}

export function finalScore(state: GameState): BoardScore {
  return scoreBoard(state.grid)
}

export function metTarget(state: GameState): boolean {
  return finalScore(state).total >= state.target
}

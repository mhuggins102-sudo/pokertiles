// The 5×5 board and the placement engine.

import type { Square } from './cards'
import {
  boundingBox,
  orientedCells,
  uniqueOrientations,
  type OrientedCell,
  type Tile,
} from './tiles'

export const BOARD_SIZE = 5
export const CENTER = 2 // the starred starting cell

export type Cell = Square | null
export type Grid = Cell[][]

export function emptyGrid(): Grid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null as Cell)
  )
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice())
}

export function isBoardEmpty(grid: Grid): boolean {
  return grid.every((row) => row.every((cell) => cell === null))
}

export function isBoardFull(grid: Grid): boolean {
  return grid.every((row) => row.every((cell) => cell !== null))
}

export function countFilled(grid: Grid): number {
  let n = 0
  for (const row of grid) for (const cell of row) if (cell !== null) n++
  return n
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE
}

// Absolute board cells occupied by a placement.
export interface Placement {
  cells: { r: number; c: number; value: Square }[]
}

// Is a set of absolute cells a legal placement on this grid?
// First placement (empty board) must cover the center; later placements must
// share at least one edge with an already-filled cell.
export function canPlace(grid: Grid, cells: Placement['cells']): boolean {
  for (const { r, c } of cells) {
    if (!inBounds(r, c)) return false
    if (grid[r][c] !== null) return false
  }

  if (isBoardEmpty(grid)) {
    return cells.some(({ r, c }) => r === CENTER && c === CENTER)
  }

  // At least one placed cell must be edge-adjacent to an existing filled cell.
  const deltas = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  return cells.some(({ r, c }) =>
    deltas.some(([dr, dc]) => {
      const nr = r + dr
      const nc = c + dc
      return inBounds(nr, nc) && grid[nr][nc] !== null
    })
  )
}

export function applyPlacement(grid: Grid, placement: Placement): Grid {
  const next = cloneGrid(grid)
  for (const { r, c, value } of placement.cells) {
    next[r][c] = value
  }
  return next
}

// Translate a normalized oriented tile to absolute coordinates.
function translate(cells: OrientedCell[], dr: number, dc: number): Placement['cells'] {
  return cells.map((cell) => ({ r: cell.r + dr, c: cell.c + dc, value: cell.value }))
}

// All legal placements of a tile at a fixed orientation.
export function legalPlacementsForOrientation(
  grid: Grid,
  cells: OrientedCell[]
): Placement[] {
  const { height, width } = boundingBox(cells)
  const out: Placement[] = []
  for (let dr = 0; dr <= BOARD_SIZE - height; dr++) {
    for (let dc = 0; dc <= BOARD_SIZE - width; dc++) {
      const abs = translate(cells, dr, dc)
      if (canPlace(grid, abs)) out.push({ cells: abs })
    }
  }
  return out
}

// All legal placements of a tile across every unique orientation.
export function legalPlacementsForTile(grid: Grid, tile: Tile): Placement[] {
  const out: Placement[] = []
  for (const cells of uniqueOrientations(tile)) {
    out.push(...legalPlacementsForOrientation(grid, cells))
  }
  return out
}

export function tileHasLegalPlacement(grid: Grid, tile: Tile): boolean {
  for (const cells of uniqueOrientations(tile)) {
    const { height, width } = boundingBox(cells)
    for (let dr = 0; dr <= BOARD_SIZE - height; dr++) {
      for (let dc = 0; dc <= BOARD_SIZE - width; dc++) {
        if (canPlace(grid, translate(cells, dr, dc))) return true
      }
    }
  }
  return false
}

// Legal placements for a single 1×1 square (blank or joker purchase).
export function legalPlacementsForSingle(grid: Grid, value: Square): Placement[] {
  const out: Placement[] = []
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const abs = [{ r, c, value }]
      if (canPlace(grid, abs)) out.push({ cells: abs })
    }
  }
  return out
}

export function singleHasLegalPlacement(grid: Grid): boolean {
  // A blank/joker is 1×1, so any single empty & valid cell works. Value is
  // irrelevant to legality, so probe with a placeholder.
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (canPlace(grid, [{ r, c, value: { kind: 'blank' } }])) return true
    }
  }
  return false
}

// Convenience for the UI: absolute cells for a tile at a chosen orientation and
// top-left translation (may be off-board / overlapping — caller checks canPlace).
export function placementFromOrientation(
  tile: Tile,
  rotation: number,
  flipped: boolean,
  dr: number,
  dc: number
): Placement {
  const cells = orientedCells(tile, rotation, flipped)
  return { cells: translate(cells, dr, dc) }
}

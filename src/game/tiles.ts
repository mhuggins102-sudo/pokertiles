// Polyomino tile shapes and orientation transforms.
//
// A tile is a small polyomino (2–4 cells). Each cell carries a Square
// (a card, or — rarely — the deck's single joker). The player may rotate
// and flip a tile freely before placing it, so we generate oriented cell
// lists on demand.

import type { Square } from './cards'

export type Offset = readonly [number, number] // [row, col]

export type ShapeName =
  | 'X1'
  | 'I2'
  | 'I3'
  | 'L3'
  | 'I4'
  | 'O4'
  | 'T4'
  | 'S4'
  | 'L4'

export interface ShapeDef {
  name: ShapeName
  size: number
  offsets: Offset[]
}

// Free polyominoes (rotation + reflection collapse to these canonical forms).
export const SHAPES: Record<ShapeName, ShapeDef> = {
  // Monomino (size 1)
  X1: { name: 'X1', size: 1, offsets: [[0, 0]] },
  // Dominoes (size 2)
  I2: { name: 'I2', size: 2, offsets: [[0, 0], [0, 1]] },
  // Trominoes (size 3)
  I3: { name: 'I3', size: 3, offsets: [[0, 0], [0, 1], [0, 2]] },
  L3: { name: 'L3', size: 3, offsets: [[0, 0], [1, 0], [1, 1]] },
  // Tetrominoes (size 4) — the five free tetrominoes
  I4: { name: 'I4', size: 4, offsets: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  O4: { name: 'O4', size: 4, offsets: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  T4: { name: 'T4', size: 4, offsets: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  S4: { name: 'S4', size: 4, offsets: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  L4: { name: 'L4', size: 4, offsets: [[0, 0], [1, 0], [2, 0], [2, 1]] },
}

// Generation excludes perfectly-straight trominoes/tetrominoes and the 2×2
// square, so 3- and 4-square tiles are always "bent". (I3/I4/O4 defs remain
// above but are unused by the generator.)
export const SHAPES_BY_SIZE: Record<number, ShapeName[]> = {
  1: ['X1'],
  2: ['I2'],
  3: ['L3'],
  4: ['T4', 'S4', 'L4'],
}

export interface Tile {
  id: number
  size: number
  shape: ShapeName
  // Parallel to the shape's offsets: values[i] sits at offsets[i].
  values: Square[]
}

// A concrete cell of a placed/oriented tile.
export interface OrientedCell {
  r: number
  c: number
  value: Square
}

function normalize(cells: OrientedCell[]): OrientedCell[] {
  let minR = Infinity
  let minC = Infinity
  for (const cell of cells) {
    if (cell.r < minR) minR = cell.r
    if (cell.c < minC) minC = cell.c
  }
  return cells.map((cell) => ({ r: cell.r - minR, c: cell.c - minC, value: cell.value }))
}

function rotateCW(cells: OrientedCell[]): OrientedCell[] {
  // (r, c) -> (c, -r)
  return normalize(cells.map((cell) => ({ r: cell.c, c: -cell.r, value: cell.value })))
}

function flipH(cells: OrientedCell[]): OrientedCell[] {
  // (r, c) -> (r, -c)
  return normalize(cells.map((cell) => ({ r: cell.r, c: -cell.c, value: cell.value })))
}

function baseCells(tile: Tile): OrientedCell[] {
  const offsets = SHAPES[tile.shape].offsets
  return normalize(
    offsets.map((off, i) => ({ r: off[0], c: off[1], value: tile.values[i] }))
  )
}

// Cells for a tile at a given orientation. rotation in 0..3 (quarter turns
// clockwise); flipped applies a horizontal reflection first.
export function orientedCells(tile: Tile, rotation: number, flipped: boolean): OrientedCell[] {
  let cells = baseCells(tile)
  if (flipped) cells = flipH(cells)
  const r = ((rotation % 4) + 4) % 4
  for (let i = 0; i < r; i++) cells = rotateCW(cells)
  return cells
}

export function boundingBox(cells: OrientedCell[]): { height: number; width: number } {
  let maxR = 0
  let maxC = 0
  for (const cell of cells) {
    if (cell.r > maxR) maxR = cell.r
    if (cell.c > maxC) maxC = cell.c
  }
  return { height: maxR + 1, width: maxC + 1 }
}

function valueKey(v: Square): string {
  switch (v.kind) {
    case 'card':
      return `c${v.card.rank}${v.card.suit}`
    case 'joker':
      return 'J'
    case 'blank':
      return 'B'
  }
}

function orientationSignature(cells: OrientedCell[]): string {
  return cells
    .map((cell) => `${cell.r},${cell.c},${valueKey(cell.value)}`)
    .sort()
    .join('|')
}

// All geometrically-distinct orientations of a tile (deduped). Used for the
// UI's rotate/flip cycle and for enumerating legal placements.
export function uniqueOrientations(tile: Tile): OrientedCell[][] {
  const seen = new Set<string>()
  const out: OrientedCell[][] = []
  for (let flip = 0; flip < 2; flip++) {
    for (let rot = 0; rot < 4; rot++) {
      const cells = orientedCells(tile, rot, flip === 1)
      const sig = orientationSignature(cells)
      if (!seen.has(sig)) {
        seen.add(sig)
        out.push(cells)
      }
    }
  }
  return out
}

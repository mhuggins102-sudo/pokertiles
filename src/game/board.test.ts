import { describe, it, expect } from 'vitest'
import {
  emptyGrid,
  applyPlacement,
  canPlace,
  CENTER,
  legalPlacementsForTile,
  tileHasLegalPlacement,
  singleHasLegalPlacement,
  isBoardEmpty,
  isBoardFull,
} from './board'
import { card } from './cards'
import type { Tile } from './tiles'

const domino: Tile = {
  id: 1,
  size: 2,
  shape: 'I2',
  values: [card(5, 'C'), card(9, 'H')],
}

describe('first placement (center rule)', () => {
  it('requires covering the center on an empty board', () => {
    const grid = emptyGrid()
    // A horizontal domino not touching center.
    expect(canPlace(grid, [
      { r: 0, c: 0, value: card(5, 'C') },
      { r: 0, c: 1, value: card(9, 'H') },
    ])).toBe(false)

    // Covering the center is allowed.
    expect(canPlace(grid, [
      { r: CENTER, c: CENTER, value: card(5, 'C') },
      { r: CENTER, c: CENTER + 1, value: card(9, 'H') },
    ])).toBe(true)
  })

  it('every legal first placement of a domino covers center', () => {
    const grid = emptyGrid()
    const placements = legalPlacementsForTile(grid, domino)
    expect(placements.length).toBeGreaterThan(0)
    for (const p of placements) {
      expect(p.cells.some((c) => c.r === CENTER && c.c === CENTER)).toBe(true)
    }
  })
})

describe('adjacency rule', () => {
  it('later placements must touch an existing tile', () => {
    let grid = emptyGrid()
    grid = applyPlacement(grid, {
      cells: [
        { r: CENTER, c: CENTER, value: card(5, 'C') },
        { r: CENTER, c: CENTER + 1, value: card(9, 'H') },
      ],
    })
    expect(isBoardEmpty(grid)).toBe(false)

    // Adjacent to the existing cells -> ok.
    expect(canPlace(grid, [
      { r: CENTER + 1, c: CENTER, value: card(2, 'S') },
      { r: CENTER + 1, c: CENTER + 1, value: card(3, 'S') },
    ])).toBe(true)

    // Far corner, not touching -> rejected.
    expect(canPlace(grid, [
      { r: 0, c: 0, value: card(2, 'S') },
      { r: 0, c: 1, value: card(3, 'S') },
    ])).toBe(false)
  })

  it('rejects overlapping an occupied cell', () => {
    let grid = emptyGrid()
    grid = applyPlacement(grid, {
      cells: [{ r: CENTER, c: CENTER, value: card(5, 'C') }],
    })
    expect(canPlace(grid, [{ r: CENTER, c: CENTER, value: card(7, 'D') }])).toBe(false)
  })
})

describe('placement enumeration', () => {
  it('rotations are considered (vertical domino placements exist)', () => {
    const grid = emptyGrid()
    const placements = legalPlacementsForTile(grid, domino)
    const hasVertical = placements.some(
      (p) => p.cells[0].c === p.cells[1].c && p.cells[0].r !== p.cells[1].r
    )
    const hasHorizontal = placements.some(
      (p) => p.cells[0].r === p.cells[1].r && p.cells[0].c !== p.cells[1].c
    )
    expect(hasVertical).toBe(true)
    expect(hasHorizontal).toBe(true)
  })
})

describe('legal-move detection', () => {
  it('reports a move on an empty board and none on a full board', () => {
    const empty = emptyGrid()
    expect(tileHasLegalPlacement(empty, domino)).toBe(true)
    expect(singleHasLegalPlacement(empty)).toBe(true)

    // Fill the board.
    let full = emptyGrid()
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        full[r][c] = card(2, 'C')
      }
    }
    expect(isBoardFull(full)).toBe(true)
    expect(tileHasLegalPlacement(full, domino)).toBe(false)
    expect(singleHasLegalPlacement(full)).toBe(false)
  })
})

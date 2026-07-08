import { describe, it, expect } from 'vitest'
import {
  newGame,
  placeBeltTile,
  placeSingle,
  refresh,
  beltCost,
  STARTING_CHIPS,
  MODES,
} from './engine'
import { CENTER, legalPlacementsForTile, legalPlacementsForSingle } from './board'

function firstBeltPlacement(state: ReturnType<typeof newGame>, index: number) {
  const tile = state.belt[index]!
  const placements = legalPlacementsForTile(state.grid, tile)
  // On an empty board every legal placement covers center; just take the first.
  return placements[0]
}

describe('game setup', () => {
  it('starts with 20 chips, a full belt, and a draw pile', () => {
    const s = newGame('easy', 42)
    expect(s.chips).toBe(STARTING_CHIPS)
    expect(s.belt.filter(Boolean)).toHaveLength(4)
    expect(s.drawPile.length).toBe(44) // 48 easy tiles - 4 on the belt
    expect(s.gameOver).toBe(false)
    expect(s.target).toBe(MODES.easy.target)
  })

  it('belt costs run 2,1,1,0 left to right', () => {
    expect([0, 1, 2, 3].map(beltCost)).toEqual([2, 1, 1, 0])
  })
})

describe('belt pricing and slide', () => {
  it('taking the free (rightmost) tile costs nothing and refills at the left', () => {
    const s = newGame('easy', 7)
    const placement = firstBeltPlacement(s, 3) // cost 0
    const next = placeBeltTile(s, 3, placement)
    expect(next.chips).toBe(STARTING_CHIPS) // free
    expect(next.belt.filter(Boolean)).toHaveLength(4)
    expect(next.placements).toBe(1)
    // A new tile entered slot 0; old slots 0,1,2 shifted to 1,2,3.
    expect(next.belt[1]).toBe(s.belt[0])
    expect(next.belt[2]).toBe(s.belt[1])
    expect(next.belt[3]).toBe(s.belt[2])
    expect(next.drawPile.length).toBe(s.drawPile.length - 1)
  })

  it('buying the most expensive (leftmost) tile only replaces that slot', () => {
    const s = newGame('easy', 7)
    const placement = firstBeltPlacement(s, 0) // cost 2
    const next = placeBeltTile(s, 0, placement)
    expect(next.chips).toBe(STARTING_CHIPS - 2)
    expect(next.belt[1]).toBe(s.belt[1])
    expect(next.belt[2]).toBe(s.belt[2])
    expect(next.belt[3]).toBe(s.belt[3])
    expect(next.belt[0]).not.toBe(s.belt[0]) // fresh draw
  })
})

describe('optional purchases', () => {
  it('placing a blank costs 2 and adds a blank square', () => {
    let s = newGame('easy', 3)
    // First move must cover center — place the free tile there.
    s = placeBeltTile(s, 3, firstBeltPlacement(s, 3))
    const single = legalPlacementsForSingle(s.grid, { kind: 'blank' })[0]
    const before = s.chips
    const next = placeSingle(s, 'blank', single)
    expect(next.chips).toBe(before - 2)
    const placed = next.grid[single.cells[0].r][single.cells[0].c]
    expect(placed?.kind).toBe('blank')
  })

  it('placing a joker costs 5 and adds a joker square', () => {
    let s = newGame('easy', 3)
    s = placeBeltTile(s, 3, firstBeltPlacement(s, 3))
    const single = legalPlacementsForSingle(s.grid, { kind: 'joker' })[0]
    const before = s.chips
    const next = placeSingle(s, 'joker', single)
    expect(next.chips).toBe(before - 5)
    const placed = next.grid[single.cells[0].r][single.cells[0].c]
    expect(placed?.kind).toBe('joker')
  })

  it('rejects purchases the player cannot afford', () => {
    let s = newGame('easy', 3)
    s = placeBeltTile(s, 3, firstBeltPlacement(s, 3))
    s = { ...s, chips: 1 }
    const single = legalPlacementsForSingle(s.grid, { kind: 'blank' })[0]
    expect(() => placeSingle(s, 'blank', single)).toThrow()
  })
})

describe('refresh', () => {
  it('costs 2, replaces the belt, and removes old tiles from the game', () => {
    const s = newGame('easy', 11)
    const oldBelt = s.belt.filter(Boolean)
    const next = refresh(s)
    expect(next.chips).toBe(STARTING_CHIPS - 2)
    expect(next.discarded).toBe(4)
    // None of the old belt tiles should reappear (they're discarded).
    const oldIds = new Set(oldBelt.map((t) => t!.id))
    for (const t of next.belt) {
      if (t) expect(oldIds.has(t.id)).toBe(false)
    }
    expect(next.drawPile.length).toBe(s.drawPile.length - 4)
  })
})

describe('placement legality via engine', () => {
  it('rejects a first placement that misses the center', () => {
    const s = newGame('easy', 4)
    const tile = s.belt[3]!
    // Force a top-left placement that avoids center.
    const bad = { cells: [{ r: 0, c: 0, value: tile.values[0] }] }
    expect(() => placeBeltTile(s, 3, bad)).toThrow()
  })

  it('accepts a first placement covering the center', () => {
    const s = newGame('easy', 4)
    const placement = firstBeltPlacement(s, 3)
    const covers = placement.cells.some((c) => c.r === CENTER && c.c === CENTER)
    expect(covers).toBe(true)
    expect(() => placeBeltTile(s, 3, placement)).not.toThrow()
  })
})

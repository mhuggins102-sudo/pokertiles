import { describe, it, expect } from 'vitest'
import { simulateGreedy } from './simulate'

describe('full-game simulation terminates', () => {
  const seeds = [1, 2, 3, 42, 100, 777, 2024, 55555]

  it.each(seeds)('easy seed %i reaches game over with a score', (seed) => {
    const r = simulateGreedy('easy', seed)
    expect(r.placements).toBeGreaterThan(0)
    expect(r.filled).toBeGreaterThan(0)
    expect(Number.isFinite(r.score)).toBe(true)
  })

  it.each(seeds)('hard seed %i reaches game over with a score', (seed) => {
    const r = simulateGreedy('hard', seed)
    expect(r.placements).toBeGreaterThan(0)
    expect(Number.isFinite(r.score)).toBe(true)
  })
})

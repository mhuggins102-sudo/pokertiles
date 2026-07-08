import { describe, it, expect } from 'vitest'
import { scoreLine, scoreBoard, HAND_VALUES } from './scoring'
import { card, JOKER, BLANK, type Square, type Suit } from './cards'
import { emptyGrid } from './board'

function line(...specs: string[]): Square[] {
  // "As" = Ace spades, "Th" = ten hearts, "JK" = joker, "__" = blank
  return specs.map((s) => {
    if (s === 'JK') return JOKER
    if (s === '__') return BLANK
    const rankChar = s.slice(0, s.length - 1)
    const suitChar = s[s.length - 1].toUpperCase() as Suit
    const rankMap: Record<string, number> = { T: 10, J: 11, Q: 12, K: 13, A: 14 }
    const rank = rankMap[rankChar] ?? Number(rankChar)
    return card(rank, suitChar)
  })
}

describe('basic hand categories', () => {
  it('high card', () => {
    expect(scoreLine(line('2c', '5d', '9h', 'Js', 'Kc')).category).toBe('high-card')
  })
  it('pair', () => {
    expect(scoreLine(line('2c', '2d', '9h', 'Js', 'Kc')).category).toBe('pair')
  })
  it('two pair', () => {
    expect(scoreLine(line('2c', '2d', '9h', '9s', 'Kc')).category).toBe('two-pair')
  })
  it('three of a kind', () => {
    expect(scoreLine(line('2c', '2d', '2h', '9s', 'Kc')).category).toBe('three-of-a-kind')
  })
  it('straight (wheel A-5)', () => {
    expect(scoreLine(line('Ac', '2d', '3h', '4s', '5c')).category).toBe('straight')
  })
  it('straight (broadway, mixed suits)', () => {
    expect(scoreLine(line('Tc', 'Jd', 'Qh', 'Ks', 'Ac')).category).toBe('straight')
  })
  it('flush', () => {
    expect(scoreLine(line('2c', '5c', '9c', 'Jc', 'Kc')).category).toBe('flush')
  })
  it('full house', () => {
    expect(scoreLine(line('2c', '2d', '2h', '9s', '9c')).category).toBe('full-house')
  })
  it('four of a kind', () => {
    expect(scoreLine(line('2c', '2d', '2h', '2s', '9c')).category).toBe('four-of-a-kind')
  })
  it('straight flush', () => {
    expect(scoreLine(line('5c', '6c', '7c', '8c', '9c')).category).toBe('straight-flush')
  })
  it('natural royal flush', () => {
    expect(scoreLine(line('Tc', 'Jc', 'Qc', 'Kc', 'Ac')).category).toBe('natural-royal-flush')
  })
  it('natural five of a kind (duplicate cards from the deck)', () => {
    expect(scoreLine(line('7c', '7d', '7h', '7s', '7c')).category).toBe('natural-five-of-a-kind')
  })
})

describe('jokers are wild', () => {
  it('joker completes a flush', () => {
    expect(scoreLine(line('2c', '5c', '9c', 'Jc', 'JK')).category).toBe('flush')
  })
  it('joker completes a straight', () => {
    expect(scoreLine(line('5c', '6d', '7h', 'JK', '9c')).category).toBe('straight')
  })
  it('joker completes four of a kind', () => {
    expect(scoreLine(line('7c', '7d', '7h', 'JK', '2c')).category).toBe('four-of-a-kind')
  })
  it('joker upgrades pair to trips over completing a lesser hand', () => {
    expect(scoreLine(line('7c', '7d', 'JK', '3s', '9c')).category).toBe('three-of-a-kind')
  })
  it('two jokers plus trips make a wild five of a kind', () => {
    expect(scoreLine(line('7c', '7d', '7h', 'JK', 'JK')).category).toBe('wild-five-of-a-kind')
  })
  it('joker completes a wild royal flush', () => {
    expect(scoreLine(line('Tc', 'Jc', 'Qc', 'JK', 'Ac')).category).toBe('wild-royal-flush')
  })
})

describe('natural vs wild ranking and values', () => {
  it('natural royal (400) outranks wild royal (160)', () => {
    expect(scoreLine(line('Tc', 'Jc', 'Qc', 'Kc', 'Ac')).points).toBe(400)
    expect(scoreLine(line('Tc', 'Jc', 'Qc', 'Kc', 'JK')).points).toBe(160)
  })
  it('natural five (300) outranks wild five (200)', () => {
    expect(scoreLine(line('9c', '9d', '9h', '9s', '9c')).points).toBe(300)
    expect(scoreLine(line('9c', '9d', '9h', '9s', 'JK')).points).toBe(200)
  })
  it('a joker used elsewhere still marks a five-of-a-kind wild', () => {
    // four natural 9s + joker -> joker becomes the fifth 9 (wild five)
    expect(scoreLine(line('9c', '9d', '9h', '9s', 'JK')).category).toBe('wild-five-of-a-kind')
  })
  it('mid-tier values follow the table', () => {
    expect(scoreLine(line('2c', '5c', '9c', 'Jc', 'Kc')).points).toBe(25) // flush
    expect(scoreLine(line('2c', '2d', '2h', '9s', '9c')).points).toBe(35) // full house
    expect(scoreLine(line('2c', '2d', '2h', '2s', '9c')).points).toBe(80) // quads
    expect(scoreLine(line('2c', '2d', '9h', '9s', 'Kc')).points).toBe(5) // two pair
  })
})

describe('blanks are fillers only', () => {
  it('blank line cannot be a flush even if suits match', () => {
    const res = scoreLine(line('2c', '5c', '9c', 'Jc', '__'))
    expect(res.category).toBe('high-card')
  })
  it('blank line cannot be a straight', () => {
    expect(scoreLine(line('5c', '6d', '7h', '8s', '__')).category).toBe('high-card')
  })
  it('blank line still scores four of a kind', () => {
    expect(scoreLine(line('7c', '7d', '7h', '7s', '__')).category).toBe('four-of-a-kind')
  })
  it('blank line cannot be a full house (needs all five)', () => {
    // 7,7,7,9,blank -> best is three of a kind
    expect(scoreLine(line('7c', '7d', '7h', '9s', '__')).category).toBe('three-of-a-kind')
  })
  it('blank plus joker still forms rank hands', () => {
    expect(scoreLine(line('7c', '7d', 'JK', '9s', '__')).category).toBe('three-of-a-kind')
  })
})

describe('unfinished lines', () => {
  it('a hole scores -25', () => {
    const res = scoreLine([card(2, 'C'), null, card(9, 'H'), card(11, 'S'), card(13, 'C')])
    expect(res.category).toBe('unfinished')
    expect(res.points).toBe(-25)
  })
})

describe('scoreBoard', () => {
  it('an empty board is all unfinished lines = -250', () => {
    const res = scoreBoard(emptyGrid())
    expect(res.total).toBe(-250)
    expect(res.rows).toHaveLength(5)
    expect(res.cols).toHaveLength(5)
  })

  it('sums row and column line scores', () => {
    // Build a board where row 0 is a flush; everything else empty.
    const grid = emptyGrid()
    grid[0] = line('2c', '5c', '9c', 'Jc', 'Kc') as any
    const res = scoreBoard(grid)
    // row0 flush; other 4 rows unfinished (-25 each) = -100.
    // all 5 columns have a hole -> unfinished (-25 each) = -125.
    expect(res.rows[0].points).toBe(HAND_VALUES.flush)
    expect(res.total).toBe(HAND_VALUES.flush - 100 - 125)
  })
})

# Poker Tiles

A single-player, score-attack spin-off of **Poker Grid**. Instead of drawing
cards, you buy polyomino **tiles** of 1–4 squares — each square carrying a
playing card (four-color deck) — off a 4-slot **conveyor belt** and place them
on a 5×5 grid. At game end, every row and column is scored as a poker hand.

This is a **playtest prototype**: the priority is a correct economy, placement
engine, and scoring, with a functional (deliberately plain) UI.

## How to play

1. **Deal** a game (Easy or Hard, optionally with a seed for reproducible runs).
2. Each turn you take the mandatory **main action** — buy one belt tile and
   place it — and any number of optional pre-actions.
3. The conveyor holds 4 tiles priced (left → right) **2, 1, 1, 0**. The
   rightmost is always **free**. After you buy a tile the belt slides right and
   a fresh tile enters the left (cost-2) slot.
4. Your **first** tile must cover the ★ center cell. Every later placement must
   share an edge with an existing tile. Tiles can be **rotated** (R) and
   **flipped** (F) before placing.
5. **Optional actions** (any order, any number, if you can afford them):
   - **Refresh belt** (−2): discard all 4 tiles (out of the game) and draw 4 new.
   - **Buy blank** (−2): a 1×1 blank square, placed immediately.
   - **Buy joker** (−5): a 1×1 wild square, placed immediately.
6. The game ends when the board fills or no legal, affordable placement remains.

You start with **20 chips** and never earn more — chips are a fixed budget.

## Scoring

Each of the 5 rows and 5 columns is a 5-card poker hand:

| Hand | Points | | Hand | Points |
|---|---|---|---|---|
| Five of a Kind | 150 | | Straight | 30 |
| Royal Flush | 120 | | Three of a Kind | 20 |
| Straight Flush | 90 | | Two Pair | 12 |
| Four of a Kind | 70 | | Pair | 5 |
| Full House | 50 | | High Card | 0 |
| Flush | 40 | | **Unfinished line** | **−25** |

- **Joker** — fully wild (any rank and suit).
- **Blank** — fills a hole so a line isn't "unfinished", but disables any hand
  needing a five-card combination (Five of a Kind, Royal/Straight Flush, Full
  House, Flush, Straight). Rank-only hands up to Four of a Kind still score.

## Difficulty

| Mode | Joker in deck | Deck squares | Target |
|---|---|---|---|
| Easy | yes (1) | 105 (19×1 + 10×2 + 10×3 + 9×4) | 300 |
| Hard | no | 104 (18×1 + 10×2 + 10×3 + 9×4) | 350 |

Every one of the 52 cards appears **twice** in the deck, and no rank ever
repeats on a single tile.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # vitest — deck/board/scoring/engine + full-game sim
npm run build      # typecheck + production build
```

### Code layout

- `src/game/` — pure, UI-free game logic:
  - `cards.ts`, `tiles.ts` — card model, polyomino shapes, rotation/flip.
  - `deckgen.ts` — seeded deck generator (bipartite constraint solve).
  - `board.ts` — 5×5 grid and the placement engine.
  - `scoring.ts` — line scoring with joker/blank rules.
  - `engine.ts` — economy, conveyor, turn actions, termination.
  - `simulate.ts` — headless auto-player for economy sanity checks.
- `src/ui/`, `src/App.tsx` — React front end.

Games are fully deterministic given a seed, so a run can be reproduced from the
game-over screen ("Replay seed").

## Open balance questions (for playtesting)

- Are the **300 / 350** targets reachable with skilled, chip-spending play?
- Is 20 chips the right budget? Are refreshes (−3) worth it?
- Do boards end too often with unavoidable holes (too constrictive)?

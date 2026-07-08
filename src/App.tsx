import { useCallback, useEffect, useMemo, useState } from 'react'
import { canPlace, type Placement } from './game/board'
import { BLANK, JOKER, type Square } from './game/cards'
import {
  BLANK_COST,
  JOKER_COST,
  MODES,
  beltCost,
  canRefresh,
  newGame,
  placeBeltTile,
  placeSingle,
  refresh,
  type GameState,
  type Mode,
} from './game/engine'
import { scoreBoard } from './game/scoring'
import { orientedCells, uniqueOrientations } from './game/tiles'
import { Board, type PreviewCell } from './ui/Board'
import { ConveyorBelt } from './ui/ConveyorBelt'
import { GameOver } from './ui/GameOver'
import { HandValues } from './ui/HandValues'
import { Hud } from './ui/Hud'
import { TileView } from './ui/TileView'

type Source =
  | { kind: 'belt'; index: number }
  | { kind: 'blank' }
  | { kind: 'joker' }
  | null

interface Selection {
  source: Source
  rotation: number
  flipped: boolean
}

const NO_SELECTION: Selection = { source: null, rotation: 0, flipped: false }

function randomSeed(): number {
  // Avoid Date/Math.random determinism concerns elsewhere; this is user-facing.
  return Math.floor(Math.random() * 1_000_000)
}

export function App() {
  const [screen, setScreen] = useState<'menu' | 'playing'>('menu')
  const [mode, setMode] = useState<Mode>('easy')
  const [seedInput, setSeedInput] = useState('')
  const [game, setGame] = useState<GameState | null>(null)
  const [sel, setSel] = useState<Selection>(NO_SELECTION)
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null)

  const start = useCallback((m: Mode, seed: number) => {
    setGame(newGame(m, seed))
    setSel(NO_SELECTION)
    setHover(null)
    setScreen('playing')
  }, [])

  // Cost of the currently selected source (for affordability checks).
  const selCost = useMemo(() => {
    if (!sel.source) return 0
    if (sel.source.kind === 'belt') return beltCost(sel.source.index)
    if (sel.source.kind === 'blank') return BLANK_COST
    return JOKER_COST
  }, [sel.source])

  // The oriented cells (normalized) of the current selection.
  const selectedCells = useMemo(() => {
    if (!game || !sel.source) return null
    if (sel.source.kind === 'belt') {
      const tile = game.belt[sel.source.index]
      if (!tile) return null
      return orientedCells(tile, sel.rotation, sel.flipped)
    }
    const value: Square = sel.source.kind === 'blank' ? BLANK : JOKER
    return [{ r: 0, c: 0, value }]
  }, [game, sel])

  // Compute the placement for a given anchor cell (mouse target). The hovered
  // cell aligns to the tile's first square.
  const placementAt = useCallback(
    (r: number, c: number): Placement | null => {
      if (!selectedCells) return null
      const anchor = selectedCells[0]
      const offR = r - anchor.r
      const offC = c - anchor.c
      return {
        cells: selectedCells.map((cell) => ({
          r: cell.r + offR,
          c: cell.c + offC,
          value: cell.value,
        })),
      }
    },
    [selectedCells]
  )

  const preview = useMemo((): { cells: PreviewCell[]; valid: boolean } => {
    if (!game || !hover) return { cells: [], valid: false }
    const p = placementAt(hover.r, hover.c)
    if (!p) return { cells: [], valid: false }
    const valid = canPlace(game.grid, p.cells) && selCost <= game.chips
    return { cells: p.cells, valid }
  }, [game, hover, placementAt, selCost])

  const commitAt = useCallback(
    (r: number, c: number) => {
      if (!game || !sel.source) return
      const p = placementAt(r, c)
      if (!p) return
      if (!canPlace(game.grid, p.cells) || selCost > game.chips) return
      try {
        let next: GameState
        if (sel.source.kind === 'belt') {
          next = placeBeltTile(game, sel.source.index, p)
        } else {
          next = placeSingle(game, sel.source.kind, p)
        }
        setGame(next)
        setSel(NO_SELECTION)
        setHover(null)
      } catch {
        /* illegal — ignore */
      }
    },
    [game, sel.source, placementAt, selCost]
  )

  const doRefresh = useCallback(() => {
    if (!game || !canRefresh(game)) return
    setGame(refresh(game))
    setSel(NO_SELECTION)
  }, [game])

  const selectSource = useCallback((source: Source) => {
    setSel({ source, rotation: 0, flipped: false })
  }, [])

  const canRotate = useMemo(() => {
    if (!game || !sel.source || sel.source.kind !== 'belt') return false
    const tile = game.belt[sel.source.index]
    return !!tile && uniqueOrientations(tile).length > 1
  }, [game, sel.source])

  // Keyboard shortcuts: R rotate, F flip, Esc cancel.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSel(NO_SELECTION)
      if (e.key === 'r' || e.key === 'R') setSel((s) => ({ ...s, rotation: (s.rotation + 1) % 4 }))
      if (e.key === 'f' || e.key === 'F') setSel((s) => ({ ...s, flipped: !s.flipped }))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const projected = useMemo(() => {
    if (!game) return { total: 0, completed: 0 }
    const s = scoreBoard(game.grid)
    const completed = [...s.rows, ...s.cols].filter((l) => l.category !== 'unfinished').length
    return { total: s.total, completed }
  }, [game])

  if (screen === 'menu' || !game) {
    return (
      <div className="menu-screen">
        <div className="brand">
          <h1>Poker&nbsp;Tiles</h1>
          <p className="tagline">
            Buy polyomino tiles off the conveyor, build a 5×5 grid, score poker hands.
          </p>
        </div>
        <div className="menu-card">
          <label className="menu-field">
            <span>Difficulty</span>
            <div className="mode-toggle">
              <button
                className={mode === 'easy' ? 'active' : ''}
                onClick={() => setMode('easy')}
              >
                Easy · joker · target {MODES.easy.target}
              </button>
              <button
                className={mode === 'hard' ? 'active' : ''}
                onClick={() => setMode('hard')}
              >
                Hard · no joker · target {MODES.hard.target}
              </button>
            </div>
          </label>
          <label className="menu-field">
            <span>Seed (optional — for reproducible playtests)</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="random"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value.replace(/[^0-9]/g, ''))}
            />
          </label>
          <button
            className="btn primary big"
            onClick={() => start(mode, seedInput ? Number(seedInput) : randomSeed())}
          >
            Deal
          </button>
        </div>
        <HandValues />
      </div>
    )
  }

  const firstMove = game.grid.flat().every((cell) => cell === null)
  const selectedTile =
    sel.source?.kind === 'belt' ? game.belt[sel.source.index] : null

  return (
    <div className="game-screen">
      <header className="topbar">
        <h1 className="logo">Poker Tiles</h1>
        <Hud game={game} projectedTotal={projected.total} completedLines={projected.completed} />
        <button className="btn ghost" onClick={() => setScreen('menu')}>
          Menu
        </button>
      </header>

      <div className="play-area">
        <section className="board-area">
          {firstMove && (
            <div className="hint">Place your first tile over the ★ center to begin.</div>
          )}
          {!firstMove && sel.source && (
            <div className="hint">
              Placing {sel.source.kind === 'belt' ? 'tile' : sel.source.kind} — click to drop the
              ● dotted square on that cell (must touch an existing tile).{' '}
              {canRotate && 'R rotate · '}F flip · Esc cancel
            </div>
          )}
          {!sel.source && <div className="hint dim">Pick a tile from the conveyor or buy a blank/joker.</div>}
          <Board
            grid={game.grid}
            preview={preview.cells}
            previewValid={preview.valid}
            anchor={preview.cells.length ? { r: preview.cells[0].r, c: preview.cells[0].c } : null}
            onHoverCell={(r, c) => setHover({ r, c })}
            onLeave={() => setHover(null)}
            onClickCell={commitAt}
          />
        </section>

        <aside className="side">
          <ConveyorBelt
            belt={game.belt}
            selectedIndex={sel.source?.kind === 'belt' ? sel.source.index : null}
            chips={game.chips}
            onSelect={(i) => selectSource({ kind: 'belt', index: i })}
          />

          {sel.source && selectedTile && (
            <div className="selected-panel">
              <div className="selected-preview">
                <TileView
                  tile={selectedTile}
                  rotation={sel.rotation}
                  flipped={sel.flipped}
                  fit={150}
                  minCell={42}
                  showAnchor
                />
              </div>
              <div className="selected-controls">
                {canRotate && (
                  <button
                    className="btn"
                    onClick={() => setSel((s) => ({ ...s, rotation: (s.rotation + 1) % 4 }))}
                  >
                    ⟳ Rotate
                  </button>
                )}
                <button className="btn" onClick={() => setSel((s) => ({ ...s, flipped: !s.flipped }))}>
                  ⇄ Flip
                </button>
                <button className="btn ghost" onClick={() => setSel(NO_SELECTION)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="actions">
            <div className="actions-title">Optional actions</div>
            <button className="btn action" disabled={!canRefresh(game)} onClick={doRefresh}>
              Refresh belt <span className="price">−3</span>
            </button>
            <button
              className={`btn action ${sel.source?.kind === 'blank' ? 'selected' : ''}`}
              disabled={game.chips < BLANK_COST}
              onClick={() => selectSource({ kind: 'blank' })}
            >
              Buy blank <span className="price">−2</span>
            </button>
            <button
              className={`btn action ${sel.source?.kind === 'joker' ? 'selected' : ''}`}
              disabled={game.chips < JOKER_COST}
              onClick={() => selectSource({ kind: 'joker' })}
            >
              Buy joker <span className="price">−5</span>
            </button>
            {(sel.source?.kind === 'blank' || sel.source?.kind === 'joker') && (
              <div className="hint dim small">
                Click an empty cell to place the {sel.source.kind}.
              </div>
            )}
          </div>
        </aside>
      </div>

      {game.gameOver && (
        <GameOver
          state={game}
          onNewGame={() => setScreen('menu')}
          onReplaySeed={() => start(game.mode, game.seed)}
        />
      )}
    </div>
  )
}

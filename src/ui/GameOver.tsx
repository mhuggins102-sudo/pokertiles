import type { GameState } from '../game/engine'
import { finalScore } from '../game/engine'
import { HAND_LABELS, type LineScore } from '../game/scoring'

function LineRow({ label, line }: { label: string; line: LineScore }) {
  return (
    <div className={`score-row ${line.points < 0 ? 'neg' : line.points > 0 ? 'pos' : ''}`}>
      <span className="score-label">{label}</span>
      <span className="score-cat">{HAND_LABELS[line.category]}</span>
      <span className="score-pts">{line.points}</span>
    </div>
  )
}

export function GameOver({
  state,
  onNewGame,
  onReplaySeed,
}: {
  state: GameState
  onNewGame: () => void
  onReplaySeed: () => void
}) {
  const score = finalScore(state)
  const met = score.total >= state.target
  return (
    <div className="overlay">
      <div className="gameover">
        <h2>Game Over</h2>
        <div className={`final-total ${met ? 'win' : 'lose'}`}>
          <span className="total-num">{score.total}</span>
          <span className="total-target">
            target {state.target} · {met ? 'reached! 🎉' : `${state.target - score.total} short`}
          </span>
        </div>

        <div className="score-grid">
          <div className="score-col">
            <h4>Rows</h4>
            {score.rows.map((l, i) => (
              <LineRow key={i} label={`R${i + 1}`} line={l} />
            ))}
          </div>
          <div className="score-col">
            <h4>Columns</h4>
            {score.cols.map((l, i) => (
              <LineRow key={i} label={`C${i + 1}`} line={l} />
            ))}
          </div>
        </div>

        <div className="gameover-meta">
          {state.placements} tiles placed · {state.chips} chips left · {state.discarded} discarded
        </div>

        <div className="gameover-actions">
          <button className="btn primary" onClick={onNewGame}>
            New game
          </button>
          <button className="btn" onClick={onReplaySeed}>
            Replay seed {state.seed}
          </button>
        </div>
      </div>
    </div>
  )
}

import type { GameState } from '../game/engine'

export function Hud({
  game,
  projectedTotal,
  completedLines,
}: {
  game: GameState
  projectedTotal: number
  completedLines: number
}) {
  return (
    <div className="hud">
      <div className="hud-stat chips">
        <span className="hud-num">{game.chips}</span>
        <span className="hud-label">chips</span>
      </div>
      <div className="hud-stat">
        <span className="hud-num">{projectedTotal}</span>
        <span className="hud-label">current score</span>
      </div>
      <div className="hud-stat">
        <span className="hud-num">{game.target}</span>
        <span className="hud-label">target ({game.mode})</span>
      </div>
      <div className="hud-stat">
        <span className="hud-num">{completedLines}/10</span>
        <span className="hud-label">lines done</span>
      </div>
      <div className="hud-stat">
        <span className="hud-num">{game.drawPile.length}</span>
        <span className="hud-label">tiles left</span>
      </div>
    </div>
  )
}

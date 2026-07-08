import { BOARD_SIZE, CENTER, type Grid } from '../game/board'
import type { Square } from '../game/cards'
import { CardFace } from './CardFace'

export interface PreviewCell {
  r: number
  c: number
  value: Square
}

export function Board({
  grid,
  preview,
  previewValid,
  anchor,
  onHoverCell,
  onLeave,
  onClickCell,
}: {
  grid: Grid
  preview: PreviewCell[]
  previewValid: boolean
  anchor: { r: number; c: number } | null
  onHoverCell: (r: number, c: number) => void
  onLeave: () => void
  onClickCell: (r: number, c: number) => void
}) {
  const previewMap = new Map<string, Square>()
  for (const p of preview) previewMap.set(`${p.r},${p.c}`, p.value)
  const anchorKey = anchor ? `${anchor.r},${anchor.c}` : ''

  return (
    <div className="board" onMouseLeave={onLeave}>
      {grid.map((row, r) =>
        row.map((cell, c) => {
          const key = `${r},${c}`
          const ghost = previewMap.get(key)
          const isAnchor = !!ghost && key === anchorKey
          const isCenter = r === CENTER && c === CENTER
          const classes = ['board-cell']
          if (isCenter) classes.push('center')
          if (cell) classes.push('occupied')
          if (ghost) classes.push(previewValid ? 'ghost-valid' : 'ghost-invalid')
          if (isAnchor) classes.push('ghost-anchor')

          return (
            <div
              key={key}
              className={classes.join(' ')}
              onMouseEnter={() => onHoverCell(r, c)}
              onClick={() => onClickCell(r, c)}
            >
              {cell ? (
                <CardFace square={cell} />
              ) : ghost ? (
                <div className="ghost">
                  <CardFace square={ghost} anchor={isAnchor} />
                </div>
              ) : isCenter ? (
                <span className="center-star">★</span>
              ) : null}
            </div>
          )
        })
      )}
      <style>{`.board{grid-template-columns:repeat(${BOARD_SIZE},1fr);grid-template-rows:repeat(${BOARD_SIZE},1fr);}`}</style>
    </div>
  )
}

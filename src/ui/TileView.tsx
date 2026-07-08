import { boundingBox, orientedCells, type Tile } from '../game/tiles'
import { CardFace } from './CardFace'

// Renders a tile as a mini grid (used in belt slots and the selected preview),
// honoring orientation. `fit` is the max pixel size of the tile's longer side;
// cell size is derived so wide tiles (e.g. the I-tetromino) never overflow.
export function TileView({
  tile,
  rotation = 0,
  flipped = false,
  fit = 60,
  minCell = 15,
}: {
  tile: Tile
  rotation?: number
  flipped?: boolean
  fit?: number
  minCell?: number
}) {
  const cells = orientedCells(tile, rotation, flipped)
  const { height, width } = boundingBox(cells)
  const cellPx = Math.max(minCell, Math.floor(fit / Math.max(height, width)))
  const map = new Map<string, (typeof cells)[number]>()
  for (const c of cells) map.set(`${c.r},${c.c}`, c)

  return (
    <div
      className="tileview"
      style={{
        gridTemplateColumns: `repeat(${width}, ${cellPx}px)`,
        gridTemplateRows: `repeat(${height}, ${cellPx}px)`,
      }}
    >
      {Array.from({ length: height }).map((_, r) =>
        Array.from({ length: width }).map((_, c) => {
          const cell = map.get(`${r},${c}`)
          return (
            <div key={`${r},${c}`} className={cell ? 'tileview-cell filled' : 'tileview-cell'}>
              {cell ? <CardFace square={cell.value} /> : null}
            </div>
          )
        })
      )}
    </div>
  )
}

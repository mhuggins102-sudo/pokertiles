import { beltCost } from '../game/engine'
import type { Tile } from '../game/tiles'
import { TileView } from './TileView'

// The 4-slot conveyor. Slot 0 (left) costs 3, slot 3 (right) is free.
export function ConveyorBelt({
  belt,
  selectedIndex,
  chips,
  onSelect,
}: {
  belt: (Tile | null)[]
  selectedIndex: number | null
  chips: number
  onSelect: (index: number) => void
}) {
  return (
    <div className="conveyor">
      <div className="conveyor-label">
        <span className="arrow">←</span> conveyor slides this way
      </div>
      <div className="belt">
        {belt.map((tile, i) => {
          const cost = beltCost(i)
          const affordable = cost <= chips
          const selected = selectedIndex === i
          return (
            <button
              key={i}
              className={[
                'slot',
                selected ? 'selected' : '',
                affordable ? '' : 'unaffordable',
                tile ? '' : 'empty',
              ].join(' ')}
              disabled={!tile || !affordable}
              onClick={() => onSelect(i)}
            >
              <span className={`cost ${cost === 0 ? 'free' : ''}`}>
                {cost === 0 ? 'FREE' : `${cost}`}
              </span>
              <div className="slot-tile">{tile ? <TileView tile={tile} fit={62} /> : null}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

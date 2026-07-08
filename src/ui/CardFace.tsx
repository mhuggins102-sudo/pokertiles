import { isRed, rankLabel, suitSymbol, type Square } from '../game/cards'

// Renders a single square's contents (card / joker / blank).
export function CardFace({ square }: { square: Square }) {
  if (square.kind === 'joker') {
    return (
      <div className="face face-joker">
        <span className="joker-star">★</span>
        <span className="joker-word">JOKER</span>
      </div>
    )
  }
  if (square.kind === 'blank') {
    return (
      <div className="face face-blank">
        <span className="blank-mark">◇</span>
      </div>
    )
  }
  const { rank, suit } = square.card
  return (
    <div className={`face face-card ${isRed(suit) ? 'red' : 'black'}`}>
      <span className="rank">{rankLabel(rank)}</span>
      <span className="suit">{suitSymbol(suit)}</span>
    </div>
  )
}

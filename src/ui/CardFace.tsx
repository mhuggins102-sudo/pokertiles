import { rankLabel, suitColorClass, suitSymbol, type Square } from '../game/cards'

// Renders a single square's contents (card / joker / blank).
// `anchor` draws the anchor marker (the square that lands under the cursor).
export function CardFace({ square, anchor = false }: { square: Square; anchor?: boolean }) {
  const anchorDot = anchor ? <span className="anchor-dot" aria-hidden /> : null

  if (square.kind === 'joker') {
    return (
      <div className="face face-joker">
        {anchorDot}
        <span className="joker-star">★</span>
        <span className="joker-word">JOKER</span>
      </div>
    )
  }
  if (square.kind === 'blank') {
    return (
      <div className="face face-blank">
        {anchorDot}
        <span className="blank-mark">◇</span>
      </div>
    )
  }
  const { rank, suit } = square.card
  return (
    <div className={`face face-card ${suitColorClass(suit)}`}>
      {anchorDot}
      <span className="rank">{rankLabel(rank)}</span>
      <span className="suit">{suitSymbol(suit)}</span>
    </div>
  )
}

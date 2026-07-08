import { HAND_LABELS, HAND_VALUES, type HandCategory } from '../game/scoring'

const ORDER: HandCategory[] = [
  'natural-royal-flush',
  'natural-five-of-a-kind',
  'wild-five-of-a-kind',
  'wild-royal-flush',
  'straight-flush',
  'four-of-a-kind',
  'full-house',
  'flush',
  'straight',
  'three-of-a-kind',
  'two-pair',
  'pair',
  'high-card',
  'unfinished',
]

export function HandValues() {
  return (
    <div className="hand-values">
      <h3>Hand values</h3>
      <ul>
        {ORDER.map((cat) => (
          <li key={cat} className={cat === 'unfinished' ? 'negative' : ''}>
            <span>{cat === 'unfinished' ? 'Unfinished line' : HAND_LABELS[cat]}</span>
            <span className="pts">{HAND_VALUES[cat]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

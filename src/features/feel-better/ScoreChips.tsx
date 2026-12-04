import type { GutTag, Rating } from '../../data';
import { chipColor, GUT_TAGS, RATINGS, type FeelItem } from './items';

/** One item: name, current word, 5 chips, end labels, and the gut tags when it's Gut. */
export function ScoreChips({
  item,
  value,
  onPick,
  tags = [],
  onTag,
}: {
  item: FeelItem;
  value?: Rating;
  onPick: (s: Rating) => void;
  tags?: GutTag[];
  onTag?: (t: GutTag) => void;
}) {
  return (
    <div className="feel-item">
      <div className="feel-item__top">
        <span className="feel-item__name">{item.name}</span>
        <span className={value ? 'feel-item__value' : 'feel-item__value feel-item__value--unset'}>
          {value ? `${value} · ${item.words[value - 1]}` : 'Tap to log'}
        </span>
      </div>
      {item.hint && <p className="feel-note">{item.hint}</p>}
      <div className="feel-chips">
        {RATINGS.map((n) => (
          <button
            key={n}
            type="button"
            className={value === n ? 'feel-chip feel-chip--on' : 'feel-chip'}
            style={value === n ? { background: chipColor(item, n) } : undefined}
            aria-pressed={value === n}
            aria-label={`${item.name} ${n}, ${item.words[n - 1]}`}
            onClick={() => onPick(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="feel-item__ends">
        <span>1 · {item.words[0]}</span>
        <span>5 · {item.words[4]}</span>
      </div>
      {item.id === 'gut' && value && onTag && (
        <div className="feel-tags">
          {GUT_TAGS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tags.includes(t.id) ? 'feel-tag feel-tag--on' : 'feel-tag'}
              aria-pressed={tags.includes(t.id)}
              onClick={() => onTag(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

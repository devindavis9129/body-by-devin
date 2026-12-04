import type { FeelItemId } from '../../data';
import { FEEL_ITEMS, feelItem } from './items';
import { toggleFeelItem } from './feel';

/** Remove what's on, tap "+ Name" to add what's off. Used on the card and in the goal's Adjust screen. */
export function FeelItemsEditor({ items, onChange }: { items: FeelItemId[]; onChange: (items: FeelItemId[]) => void }) {
  const off = FEEL_ITEMS.filter((i) => !items.includes(i.id));
  return (
    <div>
      {items.length === 0 && <p className="feel-empty">Nothing on yet. Add something below.</p>}
      {items.map(feelItem).map((i) => (
        <div key={i.id} className="feel-edit-row">
          <span className="feel-item__name">{i.name}</span>
          <button type="button" className="feel-remove" aria-label={`Remove ${i.name}`} onClick={() => onChange(toggleFeelItem(items, i.id))}>
            Remove
          </button>
        </div>
      ))}
      {off.length > 0 && (
        <>
          <p className="feel-add-label">Tap to add</p>
          <div className="feel-tags">
            {off.map((i) => (
              <button key={i.id} type="button" className="feel-tag feel-tag--add" onClick={() => onChange(toggleFeelItem(items, i.id))}>
                + {i.name}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="feel-note">Removing an item keeps its history.</p>
    </div>
  );
}

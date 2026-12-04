import { data, useSettings } from '../../data';
import { feelItemsOrDefault } from './feel';
import { FeelItemsEditor } from './FeelItemsEditor';
import './feel-better.css';

/** The goal's Adjust screen: same add/remove as Edit items on the card. */
export function FeelItemsSettings({ onDone }: { userId: string; onDone: () => void }) {
  const settings = useSettings();
  if (!settings) return null;
  return (
    <div className="card feel-card">
      <h2 className="card__title">What goes in How I feel</h2>
      <FeelItemsEditor items={feelItemsOrDefault(settings.feelItems)} onChange={(items) => void data.updateSettings({ feelItems: items })} />
      <button type="button" className="feel-btn" onClick={onDone}>
        Done
      </button>
    </div>
  );
}

// Daily Quote: the first-launch setup and the Settings "Quote interests" screen.
import { useNavigate } from 'react-router-dom';
import { InterestPicker } from './InterestPicker';
import { saveQuoteInterests, useDailyQuotePrefs } from './data';
import './QuoteSetup.css';

/** Shown once, before the app opens, until interests are picked. */
export function QuoteSetup() {
  return (
    <div className="dq-screen">
      <InterestPicker onSave={(interests, faiths) => void saveQuoteInterests(interests, faiths)} />
    </div>
  );
}

/** Settings > Quote interests. Covers the whole screen, bottom nav included. */
export function QuoteInterestsScreen() {
  const prefs = useDailyQuotePrefs();
  const navigate = useNavigate();
  const close = () => navigate('/settings', { replace: true });

  if (prefs === undefined) return <div className="dq-screen" />;

  return (
    <div className="dq-screen" role="dialog" aria-modal="true" aria-label="Quote interests">
      <button type="button" className="dq-cancel" onClick={close}>
        Cancel
      </button>
      <InterestPicker
        initial={prefs?.interests ?? []}
        initialFaiths={prefs?.faiths ?? []}
        saveLabel="Save"
        onSave={async (interests, faiths) => {
          await saveQuoteInterests(interests, faiths);
          close();
        }}
      />
    </div>
  );
}

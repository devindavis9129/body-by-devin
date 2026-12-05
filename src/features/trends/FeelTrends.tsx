// Trends: the How I feel section. Good / okay / rough day counts per item.
import { useMemo } from 'react';
import { useDailyLogs, useSettings } from '../../data';
import { todayISO } from '../../lib/dates';
import { feelItemsOrDefault } from '../feel-better/feel';
import { MIN_DAYS, feelDays, gutTagDays, type RangeDays } from './feelPatterns';

export function FeelTrends({ range }: { range: RangeDays }) {
  const logs = useDailyLogs();
  const settings = useSettings();
  const today = todayISO();

  const view = useMemo(() => {
    if (!logs || !settings) return null;
    const rows = feelDays(logs, today, range, feelItemsOrDefault(settings.feelItems));
    return { rows, tags: gutTagDays(logs, today, range) };
  }, [logs, settings, today, range]);

  if (!view) return <section className="card trends-loading" aria-hidden="true" />;

  const rangeWord = range === 7 ? 'the last 7 days' : `the last ${range} days`;

  return (
    <>
      <section className="card">
        <h2 className="card__title">Good, okay, rough days</h2>
        <ul className="trends-feel">
          {view.rows.map((r) => (
            <li key={r.id} className="trends-feel__row">
              <div className="trends-feel__head">
                <span className="trends-feel__name">{r.name}</span>
                {r.logged > 0 && r.logged < MIN_DAYS && <span className="trends-early">Early read</span>}
                <span className="trends-feel__logged">
                  {r.logged} of {range} {r.id === 'sleep' ? 'nights' : 'days'}
                </span>
              </div>
              {r.logged === 0 ? (
                <p className="card__hint trends-empty">Nothing logged in {rangeWord}.</p>
              ) : (
                <>
                  <div
                    className="trends-stack"
                    role="img"
                    aria-label={`${r.name}: ${r.good} good, ${r.okay} okay, ${r.rough} rough`}
                  >
                    {r.good > 0 && <span className="trends-stack__good" style={{ flex: r.good }} />}
                    {r.okay > 0 && <span className="trends-stack__okay" style={{ flex: r.okay }} />}
                    {r.rough > 0 && <span className="trends-stack__rough" style={{ flex: r.rough }} />}
                  </div>
                  <div className="trends-feel__counts">
                    <span className="is-good">{r.good} good</span>
                    <span className="is-okay">{r.okay} okay</span>
                    <span className="is-rough">{r.rough} rough</span>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="card__hint trends-note">
          Each day counts once, using where you ended up after any "Something changed?" updates.
        </p>
      </section>

      {view.tags.length > 0 && (
        <section className="card">
          <h2 className="card__title">Gut tags</h2>
          <ul className="trends-bars">
            {view.tags.map((t) => (
              <li key={t.tag} className="trends-bar">
                <span className="trends-bar__label">{t.label}</span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill" style={{ width: `${(t.days / range) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{t.days}</span>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Days each tag was on, out of {range}.</p>
        </section>
      )}
    </>
  );
}

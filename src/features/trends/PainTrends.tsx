// Trends: Chronic pain (Dec 8, 2026). One card per chronic spot: bars by day (flare days in coral),
// average and direction, best/worst/flare-ups, what helped on rough days, and the doctor report link.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDailyLogs, useSettings } from '../../data';
import { todayISO } from '../../lib/dates';
import { shortDate, spotView, trendWord } from '../chronic/chronic';
import type { RangeDays } from './feelPatterns';

const TREND = { better: 'going down', worse: 'going up', same: 'about the same' } as const;

export function PainTrends({ range }: { range: RangeDays }) {
  const logs = useDailyLogs();
  const settings = useSettings();
  const today = todayISO();
  const views = useMemo(
    () => (logs && settings ? settings.chronicSpots.map((s) => spotView(logs, s, today, range)) : null),
    [logs, settings, today, range],
  );
  if (!views) return <section className="card trends-loading" aria-hidden="true" />;
  if (!views.length) {
    return (
      <section className="card">
        <p className="card__hint trends-empty">Turn on Ease chronic pain in Settings, Your goals, and pick your spots.</p>
      </section>
    );
  }
  return (
    <>
      {views.map((v) => {
        const t = trendWord(v);
        return (
          <section key={v.spot.id} className="card">
            <div className="trends-head">
              <h2 className="card__title">{v.spot.label}</h2>
              <span className="trends-avg">{v.avg !== null ? `Avg ${v.avg}${t ? ` · ${TREND[t]}` : ''}` : 'No ratings yet'}</span>
            </div>
            {v.logged > 0 && (
              <>
                <div className="pain-bars" role="img" aria-label={`${v.spot.label} pain by day, last ${range} days`}>
                  {v.series.map((d) => (
                    <span key={d.date} className={`pain-bar${d.flare || (d.pain ?? 0) >= 7 ? ' is-high' : ''}${d.pain === null ? ' is-empty' : ''}`} style={{ height: `${Math.max(d.pain ?? 0, 0.3) * 10}%` }} title={d.pain !== null ? `${shortDate(d.date)}: ${d.pain}` : undefined} />
                  ))}
                </div>
                <div className="pain-axis">
                  <span>{shortDate(v.series[0].date)}</span>
                  <span>{shortDate(v.series[v.series.length - 1].date)}</span>
                </div>
                <div className="pain-tiles">
                  <span><b>{v.best}</b>best day</span>
                  <span><b>{v.worst}</b>worst day</span>
                  <span><b>{v.flares.length}</b>flare-ups</span>
                </div>
                {v.helpedRough.length > 0 && (
                  <p className="card__hint trends-note">
                    {v.helpedRough[0].label} helped on {v.helpedRough[0].count} of {v.roughDays} rough {v.roughDays === 1 ? 'day' : 'days'} (7+ or a flare-up).
                  </p>
                )}
                <p className="card__hint trends-note">Logged {v.logged} of {v.days} days.</p>
              </>
            )}
          </section>
        );
      })}
      <Link to={`/report/pain?days=${range === 7 ? 14 : range}`} className="pain-report-link">
        Make a report for my doctor
      </Link>
    </>
  );
}

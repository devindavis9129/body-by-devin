// Trends: the Mind section. Counts, ratings and picked labels only. Never anything typed.
import { useMemo } from 'react';
import { useJournalEntries, useMindSessions } from '../../data';
import { todayISO } from '../../lib/dates';
import type { RangeDays } from './feelPatterns';
import { HELP_DAYS, MIN_RATED, dropLine, journalStats, shelfUse, skillHelp, topFeelings, urgeRows, type SkillHelp } from './mindPatterns';

function HelpRow({ r }: { r: SkillHelp }) {
  return (
    <li className="trends-feel__row">
      <div className="trends-feel__head">
        <span className="trends-feel__name">{r.title}</span>
        <span className="trends-feel__logged">{r.rated} rated</span>
      </div>
      <div className="trends-stack" role="img" aria-label={`${r.title}: ${r.yes} yes, ${r.little} a little, ${r.no} not really`}>
        {r.yes > 0 && <span className="trends-stack__good" style={{ flex: r.yes }} />}
        {r.little > 0 && <span className="trends-stack__okay" style={{ flex: r.little }} />}
        {r.no > 0 && <span className="trends-stack__rough" style={{ flex: r.no }} />}
      </div>
      <div className="trends-feel__counts">
        <span className="is-good">{r.yes} yes</span>
        <span className="is-okay">{r.little} a little</span>
        <span className="is-rough">{r.no} not really</span>
      </div>
    </li>
  );
}

export function MindTrends({ range }: { range: RangeDays }) {
  const sessions = useMindSessions();
  const journal = useJournalEntries();
  const today = todayISO();

  const view = useMemo(() => {
    if (!sessions || !journal) return null;
    return {
      help: skillHelp(sessions, today),
      shelves: shelfUse(sessions, today, range),
      feelings: topFeelings(sessions, today, range),
      urges: urgeRows(sessions, today, range),
      journal: journalStats(journal, today, range),
    };
  }, [sessions, journal, today, range]);

  if (!view) return <section className="card trends-loading" aria-hidden="true" />;

  const total = view.shelves.reduce((s, x) => s + x.count, 0);
  const shelfMax = Math.max(1, ...view.shelves.map((s) => s.count));
  const featMax = Math.max(1, ...view.feelings.map((f) => f.count));
  const moodMax = Math.max(1, ...view.journal.moods.map((m) => m.count));

  return (
    <>
      <section className="card">
        <h2 className="card__title">What's helping</h2>
        {view.help.helping.length === 0 ? (
          <p className="card__hint trends-empty">
            A skill shows here once you've answered "Did that help?" for it {MIN_RATED} times.
          </p>
        ) : (
          <ul className="trends-feel">
            {view.help.helping.map((r) => (
              <HelpRow key={r.skillId} r={r} />
            ))}
          </ul>
        )}
        {view.help.notYet.length > 0 && (
          <>
            <h3 className="trends-sub">Hasn't clicked yet</h3>
            <ul className="trends-feel">
              {view.help.notYet.map((r) => (
                <HelpRow key={r.skillId} r={r} />
              ))}
            </ul>
            <p className="card__hint trends-note">Not every skill fits every person. Fine to lean on the ones that work.</p>
          </>
        )}
        <p className="card__hint trends-note">Based on the last {HELP_DAYS} days of "Did that help?" answers.</p>
      </section>

      <section className="card">
        <div className="trends-head">
          <h2 className="card__title">Skills you used</h2>
          <span className="trends-avg">{total} in {range} days</span>
        </div>
        <ul className="trends-bars trends-note">
          {view.shelves.map((s) => (
            <li key={s.shelf} className="trends-bar trends-bar--wide">
              <span className="trends-bar__label">{s.title}</span>
              <span className="trends-bar__track">
                <span className="trends-bar__fill trends-bar__fill--calm" style={{ width: `${(s.count / shelfMax) * 100}%` }} />
              </span>
              <span className="trends-bar__num">{s.count}</span>
            </li>
          ))}
        </ul>
      </section>

      {view.feelings.length > 0 && (
        <section className="card">
          <h2 className="card__title">Feelings you named</h2>
          <ul className="trends-bars trends-note">
            {view.feelings.map((f) => (
              <li key={f.label} className="trends-bar">
                <span className="trends-bar__label">{f.label}</span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill trends-bar__fill--calm" style={{ width: `${(f.count / featMax) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{f.count}</span>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Picked inside skills in the last {range} days.</p>
        </section>
      )}

      {view.urges.length > 0 && (
        <section className="card">
          <h2 className="card__title">Urges</h2>
          <ul className="trends-feel">
            {view.urges.map((u) => {
              const drop = dropLine(u);
              return (
                <li key={u.urge} className="trends-feel__row">
                  <div className="trends-feel__head">
                    <span className="trends-feel__name">{u.urge}</span>
                    <span className="trends-feel__logged">
                      {u.rides} {u.rides === 1 ? 'time' : 'times'}
                    </span>
                  </div>
                  {u.rides > 0 && (
                    <p className="trends-runner__line">
                      Rode it out {u.rodeOut} of {u.rides}.
                    </p>
                  )}
                  {drop && <p className="card__hint trends-empty">{drop}</p>}
                </li>
              );
            })}
          </ul>
          <p className="card__hint trends-note">
            From urge surfing. Every ride counts, even the ones that didn't go how you wanted.
          </p>
        </section>
      )}

      <section className="card">
        <div className="trends-head">
          <h2 className="card__title">Journal</h2>
          <span className="trends-avg">
            {view.journal.days} {view.journal.days === 1 ? 'day' : 'days'} in {range}
          </span>
        </div>
        {view.journal.moods.some((m) => m.count > 0) ? (
          <ul className="trends-bars trends-note">
            {view.journal.moods.map((m) => (
              <li key={m.mood} className="trends-bar">
                <span className="trends-bar__label">{m.mood}</span>
                <span className="trends-bar__track">
                  <span
                    className={`trends-bar__fill trends-bar__fill--${m.mood === 'Good' ? 'good' : m.mood === 'Okay' ? 'okay' : 'rough'}`}
                    style={{ width: `${(m.count / moodMax) * 100}%` }}
                  />
                </span>
                <span className="trends-bar__num">{m.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card__hint trends-note">Mood tags you add to entries show up here. What you write never does.</p>
        )}
      </section>
    </>
  );
}

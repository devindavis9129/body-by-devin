// Trends: the Mind section. Counts, ratings and picked labels only. Never anything typed.
import { useMemo } from 'react';
import { useJournalEntries, useMindPrefs, useMindSessions } from '../../data';
import { todayISO } from '../../lib/dates';
import type { RangeDays } from './feelPatterns';
import { HELP_DAYS, MIN_RATED, dropLine, feelingDrops, journalStats, pleaseLow, shelfUse, skillHelp, topFeelings, topTraps, towardWeeks, urgeRows, type Drop, type SkillHelp } from './mindPatterns';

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

const FEEL_WORD = { bigger: 'Bigger', same: 'Same', smaller: 'Smaller', '': '' } as const;
const weekLabel = (w: string) => {
  const [, m, d] = w.split('-').map(Number);
  return `${m}/${d}`;
};

function DropRow({ name, d, unit, max }: { name: string; d: Drop; unit: string; max: number }) {
  const fell = d.after < d.before;
  return (
    <li className="trends-feel__row">
      <div className="trends-feel__head">
        <span className="trends-feel__name">{name}</span>
        <span className="trends-feel__logged">
          {d.uses} {d.uses === 1 ? 'time' : 'times'}
        </span>
      </div>
      <ul className="trends-bars">
        <li className="trends-bar">
          <span className="trends-bar__label">Before</span>
          <span className="trends-bar__track">
            <span className="trends-bar__fill trends-bar__fill--rough" style={{ width: `${(d.before / max) * 100}%` }} />
          </span>
          <span className="trends-bar__num">{d.before}{unit}</span>
        </li>
        <li className="trends-bar">
          <span className="trends-bar__label">After</span>
          <span className="trends-bar__track">
            <span className="trends-bar__fill trends-bar__fill--good" style={{ width: `${(d.after / max) * 100}%` }} />
          </span>
          <span className="trends-bar__num">{d.after}{unit}</span>
        </li>
      </ul>
      <p className="card__hint trends-empty">
        {fell ? `Down about ${Math.round((d.before - d.after) * 10) / 10}${unit} on average.` : 'Holding about the same. Sometimes the feeling fits the facts, and that counts too.'}
      </p>
    </li>
  );
}

export function MindTrends({ range }: { range: RangeDays }) {
  const sessions = useMindSessions();
  const journal = useJournalEntries();
  const mindPrefs = useMindPrefs();
  const today = todayISO();

  const view = useMemo(() => {
    if (!sessions || !journal || mindPrefs === undefined) return null;
    return {
      help: skillHelp(sessions, today),
      shelves: shelfUse(sessions, today, range),
      feelings: topFeelings(sessions, today, range),
      urges: urgeRows(sessions, today, range),
      journal: journalStats(journal, today, range),
      drops: feelingDrops(sessions, today, range),
      traps: topTraps(sessions, today, range),
      please: pleaseLow(sessions, today, range),
      weeks: towardWeeks(sessions, mindPrefs?.lifeMap ?? null, today, range),
    };
  }, [sessions, journal, mindPrefs, today, range]);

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

      {(view.drops.facts || view.drops.thoughts) && (
        <section className="card">
          <h2 className="card__title">Feeling check</h2>
          <ul className="trends-feel">
            {view.drops.facts && <DropRow name="Check the facts (how strong, 0 to 10)" d={view.drops.facts} unit="" max={10} />}
            {view.drops.thoughts && <DropRow name="Thought records (how much you believed it)" d={view.drops.thoughts} unit="%" max={100} />}
          </ul>
          <p className="card__hint trends-note">Average before and after, last {range} days. Only times you rated both.</p>
        </section>
      )}

      {view.traps.length > 0 && (
        <section className="card">
          <h2 className="card__title">Your most common thinking traps</h2>
          <ul className="trends-bars trends-note">
            {view.traps.map((t) => (
              <li key={t.label} className="trends-bar trends-bar--wide">
                <span className="trends-bar__label">{t.label}</span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill trends-bar__fill--calm" style={{ width: `${(t.count / view.traps[0].count) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{t.count}</span>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Spotted in thought records and Check the facts. Knowing your usual ones makes them easier to catch.</p>
        </section>
      )}

      {view.weeks.length > 0 && (
        <section className="card">
          <h2 className="card__title">Life Map</h2>
          <ul className="trends-bars trends-note">
            {view.weeks.map((w) => (
              <li key={w.week} className="trends-bar trends-bar--wide">
                <span className="trends-bar__label">
                  Week of {weekLabel(w.week)}
                  {w.feel && <span className="card__hint"> · {FEEL_WORD[w.feel]}</span>}
                </span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill trends-bar__fill--good" style={{ width: `${(w.moves / Math.max(1, ...view.weeks.map((x) => x.moves))) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{w.moves}</span>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Toward moves each week. Bigger / Same / Smaller is how the struggles felt that week.</p>
        </section>
      )}

      {view.please.checks > 0 && (
        <section className="card">
          <div className="trends-head">
            <h2 className="card__title">Basics running low</h2>
            <span className="trends-avg">
              {view.please.checks} {view.please.checks === 1 ? 'check' : 'checks'}
            </span>
          </div>
          {view.please.low.length ? (
            <ul className="trends-bars trends-note">
              {view.please.low.map((r) => (
                <li key={r.key} className="trends-bar trends-bar--wide">
                  <span className="trends-bar__label">{r.label}</span>
                  <span className="trends-bar__track">
                    <span className="trends-bar__fill trends-bar__fill--rough" style={{ width: `${(r.count / view.please.checks) * 100}%` }} />
                  </span>
                  <span className="trends-bar__num">{r.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="card__hint trends-note">The basics looked covered every time you checked.</p>
          )}
          <p className="card__hint trends-note">From PLEASE checks in the last {range} days.</p>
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

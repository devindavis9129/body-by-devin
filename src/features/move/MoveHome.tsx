// Move tab home: day level, "For you today", and the routine list.
import { Link } from 'react-router-dom';
import { useMovementPrefs, type DayLevel } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { ZONES } from '../bodymap';
import { LEVEL_HINTS, LEVEL_LABELS, ROUTINES, type Routine } from './library';
import { saveDayLevel } from './data';
import { suggest } from './suggest';
import { useMoveContext } from './useMoveContext';
import { LevelPicker } from './LevelPicker';
import './move.css';

const zonesLine = (r: Routine) => r.zones.slice(0, 3).map((z) => ZONES[z]).join(' · ');

export function MoveHome() {
  const today = todayISO();
  const ctx = useMoveContext(today);
  const prefs = useMovementPrefs();
  if (!ctx || prefs === undefined) return <PageHeader title="Move" />;

  const s = suggest(ctx);
  const picked = prefs?.dayLevel?.date === today ? prefs.dayLevel.level : null;
  const level: DayLevel = picked ?? s.level;
  const version = s.routine.versions[level];

  return (
    <>
      <PageHeader title="Move" subtitle="Ideas and routines" />
      <div className="stack">
        <section className="card">
          <h2 className="card__title">What kind of day?</h2>
          <LevelPicker value={level} onChange={(l) => saveDayLevel(today, l)} label="Kind of day" />
          <p className="card__hint move-hint">
            {LEVEL_HINTS[level]}
            {picked === null ? ' · suggested for today' : picked !== s.level ? ` · suggested: ${LEVEL_LABELS[s.level]}` : ''}
          </p>
        </section>

        <section className="card">
          <h2 className="card__title">For you today</h2>
          <ul className="move-reasons" aria-label="Why this one">
            {s.reasons.map((r) => (
              <li key={r} className="chip">
                {r}
              </li>
            ))}
          </ul>
          <Link to={`/move/${s.routine.id}?level=${level}`} className="move-row move-row--featured">
            <span>
              <span className="move-row__name">{s.routine.name}</span>
              <span className="move-row__sub">
                {LEVEL_LABELS[level]} version · about {version.minutes} min
              </span>
            </span>
            <ChevronRightIcon />
          </Link>
        </section>

        <section className="card">
          <h2 className="card__title">Routines</h2>
          <ul className="move-list">
            {ROUTINES.map((r) => (
              <li key={r.id}>
                <Link to={`/move/${r.id}?level=${level}`} className="move-row">
                  <span>
                    <span className="move-row__name">{r.name}</span>
                    <span className="move-row__sub">
                      {r.blurb} · {zonesLine(r)}
                    </span>
                  </span>
                  <ChevronRightIcon />
                </Link>
              </li>
            ))}
          </ul>
          <p className="card__hint move-hint">
            Open one to check off moves, swap any you want, and log it to Today.
          </p>
        </section>
      </div>
    </>
  );
}

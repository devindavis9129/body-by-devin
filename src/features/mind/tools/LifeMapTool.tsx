// Life Map (the ACT Matrix): what matters, struggles inside, away moves, toward moves,
// with "Me, noticing" in the middle. Design: claude/mind-skill-life-map.md (project).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMindPrefs, useMindSessions, type LifeMap } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { VALUES } from '../figure';
import { listWords } from '../feelings';
import { AWAY_MOVES, STRUGGLES, emptyLifeMap, feelNumber, towardCount, towardInbox, weekKey } from '../lifemap';
import { buzz, logSession, saveLifeMap, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, Switch, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type ListKey = 'values' | 'struggles' | 'away';
type Step = ListKey | 'aware' | 'toward' | 'one';
const SETUP: Step[] = ['values', 'struggles', 'away', 'aware', 'toward', 'one'];
const HEAD: Record<ListKey, [string, string, string[]]> = {
  values: ['What matters to you?', 'Who and what matters most. Pick any, or add your own.', VALUES],
  struggles: ['What shows up inside that gets in the way?', 'Thoughts, feelings, memories, urges.', STRUGGLES],
  away: ['What do you do to get away from those?', 'Everyone has away moves. Noticing them is the skill.', AWAY_MOVES],
};

function Grid({ map, highlight, scale = 1, onTap }: { map: LifeMap; highlight?: boolean; scale?: number; onTap?: (q: Step) => void }) {
  const box = (q: Step, title: string, items: string[], cls: string, style?: CSSProperties) => {
    const body = (
      <>
        <h3>{title}</h3>
        {items.length ? (
          <ul>
            {items.slice(0, 5).map((x) => (
              <li key={x}>{x}</li>
            ))}
            {items.length > 5 && <li>+{items.length - 5} more</li>}
          </ul>
        ) : (
          <p className="mind-muted mind-small">{onTap ? 'Tap to add' : 'Nothing yet'}</p>
        )}
      </>
    );
    return onTap ? (
      <button type="button" className={`mind-q ${cls}`} style={style} onClick={() => onTap(q)}>
        {body}
      </button>
    ) : (
      <div className={`mind-q ${cls}`} style={style}>
        {body}
      </div>
    );
  };
  return (
    <div className="mind-matrix">
      <div className="mind-axis">
        <span>← Away</span>
        <span>What I do</span>
        <span>Toward →</span>
      </div>
      <div className="mind-mx">
        {box('away', 'Away moves', map.away, `is-away${highlight ? ' is-lit' : ''}`)}
        {box('toward', 'Toward moves', map.toward.map((t) => t.text), 'is-toward')}
        {box('struggles', 'Struggles inside', map.struggles, `is-away${highlight ? ' is-lit' : ''}`, { transform: `scale(${scale})` })}
        {box('values', 'What matters', map.values, 'is-toward')}
        <div className="mind-me" aria-hidden="true">
          Me,
          <br />
          noticing
        </div>
      </div>
      <div className="mind-axis">
        <span />
        <span>What shows up inside</span>
        <span />
      </div>
    </div>
  );
}

function GrowthChart({ points }: { points: { week: string; toward: number; feel: number | null }[] }) {
  const w = 300;
  const h = 130;
  const n = points.length;
  const maxT = Math.max(3, ...points.map((p) => p.toward));
  const x = (i: number) => (n <= 1 ? w / 2 : 20 + (i * (w - 40)) / (n - 1));
  const yT = (v: number) => h - 20 - ((h - 34) * v) / maxT;
  const yF = (v: number) => h - 20 - ((h - 34) * (v - 1)) / 2;
  const feelPts = points.map((p, i) => (p.feel === null ? null : `${x(i)},${yF(p.feel)}`)).filter(Boolean);
  return (
    <>
      <svg className="mind-wave" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Toward moves per week and how big the struggles felt">
        <polyline fill="none" strokeWidth="3" style={{ stroke: 'var(--accent)' }} points={points.map((p, i) => `${x(i)},${yT(p.toward)}`).join(' ')} />
        {points.map((p, i) => (
          <circle key={`t${p.week}`} cx={x(i)} cy={yT(p.toward)} r="4" style={{ fill: 'var(--accent)' }} />
        ))}
        {points.map((p, i) => (p.feel === null ? null : <circle key={`f${p.week}`} cx={x(i)} cy={yF(p.feel)} r="4" style={{ fill: '#e6a578' }} />))}
        {feelPts.length > 1 && <polyline fill="none" strokeWidth="3" strokeDasharray="6 5" style={{ stroke: '#e6a578' }} points={feelPts.join(' ')} />}
        {points.map((p, i) => (
          <text key={p.week} x={x(i)} y={h - 4} fontSize="10" textAnchor="middle" style={{ fill: 'var(--muted)' }}>
            {p.week.slice(5)}
          </text>
        ))}
      </svg>
      <p className="mind-muted mind-small">
        <span style={{ color: 'var(--mind-link)' }}>━ Toward moves</span> · <span style={{ color: '#c4627a' }}>┅ How big the struggles feel (your rating)</span>
      </p>
    </>
  );
}

type View = { at: 'setup'; i: number } | { at: 'edit'; step: Step } | { at: 'map' } | { at: 'growth' } | { at: 'done'; sessionId: string | null };

export function LifeMapTool({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const sessions = useMindSessions() ?? [];
  const [map, setMapState] = useState<LifeMap>(() => prefs?.lifeMap ?? emptyLifeMap());
  const [view, setView] = useState<View>(() => (prefs?.lifeMap?.setupDone ? { at: 'map' } : { at: 'setup', i: 0 }));
  const [own, setOwn] = useState('');
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);
  const vibrate = prefs?.vibrate ?? true;
  const wk = weekKey();
  const thisWeek = map.weeks[wk] ?? { move: '', done: false, feel: '' as const };
  const setMap = (m: LifeMap) => {
    setMapState(m);
    void saveLifeMap(m);
  };
  const setWeek = (p: Partial<LifeMap['weeks'][string]>) => setMap({ ...map, weeks: { ...map.weeks, [wk]: { ...thisWeek, ...p } } });
  const inbox = towardInbox(sessions, map);
  const valuesWords = map.values.length ? listWords(map.values.map((v) => v.toLowerCase())) : 'what matters';

  /** One setup/edit screen. */
  const stepScreen = (step: Step) => {
    if (step === 'values' || step === 'struggles' || step === 'away') {
      const [h, sub, opts] = HEAD[step];
      const list = map[step];
      return (
        <>
          <h2 className="mind-done__head">{h}</h2>
          <p className="mind-muted">{sub}</p>
          <Options label={h} options={[...new Set([...opts, ...list])].map((x) => ({ id: x, label: x }))} value={list} onPick={(x) => setMap({ ...map, [step]: toggleIn(list, x) })} />
          <div className="mind-addrow">
            <input className="input" value={own} maxLength={60} onChange={(e) => setOwn(e.target.value)} placeholder="Your own" aria-label="Add your own" />
            <button
              type="button"
              className="btn"
              onClick={() => {
                const v = own.trim();
                if (v && !list.includes(v)) setMap({ ...map, [step]: [...list, v] });
                setOwn('');
              }}
            >
              Add
            </button>
          </div>
          <Grid map={map} />
        </>
      );
    }
    if (step === 'aware') {
      return (
        <>
          <h2 className="mind-done__head">Notice this</h2>
          <p className="mind-muted">Do your away moves bring you closer to {valuesWords}? Over time, do they make the struggles bigger or smaller?</p>
          <Grid map={map} highlight />
          <p className="mind-reflect">Away moves usually bring quick relief. But they can feed the struggles and pull you off course. No right answer here. Just notice.</p>
        </>
      );
    }
    if (step === 'toward') {
      const texts = map.toward.map((t) => t.text);
      return (
        <>
          <h2 className="mind-done__head">What could you do that moves you toward what matters?</h2>
          <p className="mind-muted">Even with the struggles still there.</p>
          {inbox.length > 0 && (
            <>
              <p className="mind-group">Saved from your other skills</p>
              <Options
                label="Saved from your other skills"
                options={inbox.map((t) => ({ id: t.text, label: t.text, sub: `From ${t.source}` }))}
                value={[]}
                onPick={(x) => {
                  const t = inbox.find((y) => y.text === x)!;
                  setMap({ ...map, toward: [...map.toward, t] });
                }}
              />
            </>
          )}
          <div className="mind-addrow">
            <input className="input" value={own} maxLength={120} onChange={(e) => setOwn(e.target.value)} placeholder="Your own toward move" aria-label="Your own toward move" />
            <button
              type="button"
              className="btn"
              onClick={() => {
                const v = own.trim();
                if (v && !texts.includes(v)) setMap({ ...map, toward: [...map.toward, { text: v, source: 'Mine' }] });
                setOwn('');
              }}
            >
              Add
            </button>
          </div>
          {map.toward.length > 0 && (
            <ul className="mind-list">
              {map.toward.map((t) => (
                <li key={t.text}>
                  <span>
                    {t.text} <span className="mind-muted mind-small">{t.source !== 'Mine' ? `· ${t.source}` : ''}</span>
                  </span>
                  <button type="button" className="link-btn" aria-label={`Remove ${t.text}`} onClick={() => setMap({ ...map, toward: map.toward.filter((x) => x.text !== t.text) })}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }
    return (
      <>
        <h2 className="mind-done__head">One toward move this week</h2>
        <p className="mind-muted">Pick one. Check it off when you do it.</p>
        {map.toward.length ? (
          <Options label="This week's move" options={map.toward.map((t) => ({ id: t.text, label: t.text }))} value={thisWeek.move ? [thisWeek.move] : []} onPick={(x) => setWeek({ move: thisWeek.move === x ? '' : x, done: false })} />
        ) : (
          <p className="mind-muted">Go back and add a toward move first, or skip this for now.</p>
        )}
      </>
    );
  };

  const finishMap = async () => {
    setView({ at: 'done', sessionId: null });
    const id = await logSession('map', Date.now() - started.current, true, {
      details: { values: map.values.length, struggles: map.struggles.length, away: map.away.length, toward: map.toward.length, ...(thisWeek.feel ? { feel: thisWeek.feel } : {}), weekDone: thisWeek.done },
    }).catch(() => null);
    setView({ at: 'done', sessionId: id });
  };

  if (view.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Map updated."
          detail={thisWeek.move ? `This week: ${thisWeek.move}${thisWeek.done ? ' ✓' : ''}` : 'Come back anytime to add to it.'}
          sessionId={view.sessionId}
          onAgain={() => setView({ at: 'map' })}
          againLabel="Back to my map"
        />
      </>
    );
  }

  if (view.at === 'setup' || view.at === 'edit') {
    const step = view.at === 'setup' ? SETUP[view.i] : view.step;
    const last = view.at === 'setup' && view.i === SETUP.length - 1;
    return (
      <>
        <PageHeader title={skill.title} subtitle={view.at === 'setup' ? `Setup ${view.i + 1} of ${SETUP.length}` : 'Edit'} back backTo={`/mind/shelf/${skill.shelf}`} />
        <section className="card" aria-live="polite">
          {stepScreen(step)}
          <div className="mind-ctrl">
            <button
              type="button"
              className="btn"
              onClick={() => {
                setOwn('');
                if (view.at === 'edit') setView({ at: 'map' });
                else if (view.i > 0) setView({ at: 'setup', i: view.i - 1 });
              }}
              disabled={view.at === 'setup' && view.i === 0}
            >
              Back
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setOwn('');
                if (view.at === 'edit') return setView({ at: 'map' });
                if (last) {
                  setMap({ ...map, setupDone: true });
                  setView({ at: 'map' });
                } else setView({ at: 'setup', i: view.i + 1 });
              }}
            >
              {view.at === 'edit' ? 'Done' : last ? 'See my map' : 'Next'}
            </button>
          </div>
        </section>
      </>
    );
  }

  if (view.at === 'growth') {
    const weeks = Object.keys(map.weeks).sort().slice(-7);
    if (!weeks.includes(wk)) weeks.push(wk);
    const points = weeks.map((w) => ({ week: w, toward: towardCount(sessions, map, w), feel: feelNumber(map.weeks[w]?.feel ?? '') }));
    const qs = ['What have you noticed about your away moves?', 'Which toward moves mattered most?', "What's growing in you?"];
    return (
      <>
        <PageHeader title="Reflection and growth" subtitle="Optional. A longer look at how things are moving." back backTo={`/mind/shelf/${skill.shelf}`} />
        <section className="card">
          <GrowthChart points={points} />
          {weeks.length < 2 && <p className="mind-muted mind-small">The chart fills in as the weeks go by.</p>}
          {qs.map((q, i) => (
            <TextLine
              key={q}
              label={q}
              value={map.reflections[i]}
              optional
              max={1000}
              onChange={(v) => {
                const r = [...map.reflections] as LifeMap['reflections'];
                r[i] = v;
                setMap({ ...map, reflections: r });
              }}
            />
          ))}
          <button type="button" className="btn btn--primary btn--block" onClick={() => setView({ at: 'map' })}>
            Back to my map
          </button>
        </section>
      </>
    );
  }

  const scale = map.shrink && thisWeek.feel ? { bigger: 1.06, same: 1, smaller: 0.86 }[thisWeek.feel] : 1;
  return (
    <>
      <PageHeader title={skill.title} subtitle="Tap any box to add to it." back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <Grid map={map} scale={scale} onTap={(q) => setView({ at: 'edit', step: q })} />
        {thisWeek.move ? (
          <button
            type="button"
            className={`btn btn--block${thisWeek.done ? ' btn--primary' : ''}`}
            onClick={() => {
              setWeek({ done: !thisWeek.done });
              buzz(vibrate);
            }}
          >
            {thisWeek.done ? `Done this week ✓ ${thisWeek.move}` : `This week: ${thisWeek.move}`}
          </button>
        ) : (
          <button type="button" className="btn btn--block" onClick={() => setView({ at: 'edit', step: 'one' })}>
            Pick a toward move for this week
          </button>
        )}
        {inbox.length > 0 && (
          <button type="button" className="link-btn" onClick={() => setView({ at: 'edit', step: 'toward' })}>
            {inbox.length} new toward move{inbox.length === 1 ? '' : 's'} from your other skills
          </button>
        )}
        <div className="mind-sort">
          <p className="mind-group">Weekly look-back</p>
          <p className="mind-muted mind-small">This week: {towardCount(sessions, map, wk)} toward move{towardCount(sessions, map, wk) === 1 ? '' : 's'}.</p>
          <p className="mind-group">The struggles feel:</p>
          <Options
            label="The struggles feel"
            options={[{ id: 'bigger', label: 'Bigger' }, { id: 'same', label: 'Same' }, { id: 'smaller', label: 'Smaller' }]}
            value={thisWeek.feel ? [thisWeek.feel] : []}
            onPick={(x) => setWeek({ feel: thisWeek.feel === x ? '' : (x as 'bigger' | 'same' | 'smaller') })}
          />
          <Switch label="Show struggles growing or shrinking on the map" sub="Based only on your own rating." on={map.shrink} onChange={(on) => setMap({ ...map, shrink: on })} />
        </div>
        <button type="button" className="btn btn--block" onClick={() => setView({ at: 'growth' })}>
          Reflection and growth
        </button>
        <button type="button" className="btn btn--primary btn--block" onClick={() => void finishMap()}>
          Done
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

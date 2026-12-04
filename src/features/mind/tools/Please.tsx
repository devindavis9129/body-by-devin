// PLEASE ("Running on empty?", DBT): pulls today's basics from the rest of the app and only
// asks what's missing. Design: claude/mind-skill-please.md (project).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { data } from '../../../data';
import { todayISO } from '../../../lib/dates';
import { PageHeader } from '../../../ui/PageHeader';
import { localDay } from '../../bodymap/logic';
import { listWords, pleaseTiles, type PleaseInput } from '../feelings';
import { logSession, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Loaded = Omit<PleaseInput, 'sick' | 'sleepQuick' | 'substances' | 'substancesSkipped'>;
const SUBSTANCES = ['Alcohol', 'Weed', 'More caffeine than usual', 'Other', 'None'];

async function loadToday(): Promise<Loaded> {
  const today = todayISO();
  const [checks, meals, log, moves, water, waterSet, settings] = await Promise.all([
    data.getBodyCheckIns(localDay()),
    data.listMealEntries(),
    data.getDailyLog(today),
    data.listMovementEntries(),
    data.getWaterDay(today),
    data.getWaterSettings(),
    data.getSettings(),
  ]);
  return {
    hour: new Date().getHours(),
    painOnMap: checks.some((c) => !!c.feel.pain),
    meals: meals.length ? meals.filter((m) => m.date === today).length : null,
    sleepScore: log?.feel?.sleep ?? null,
    sleepHours: log?.sleepHours ?? null,
    moveMinutes: moves.filter((m) => m.date === today).reduce((n, m) => n + m.minutes, 0),
    waterCups: water?.entries.length ?? log?.waterCups ?? 0,
    waterGoal: waterSet?.goalCups ?? settings.waterGoalCups,
  };
}

/** Milliseconds since `start` (kept outside the component so it reads as an event-time value). */
const elapsed = (start: number) => Date.now() - start;

type Stage = { at: 'run' } | { at: 'done'; sessionId: string | null };

export function Please({ skill }: ToolProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [sick, setSick] = useState<boolean | null>(null);
  const [sleepQuick, setSleepQuick] = useState<'' | 'Rough' | 'Okay' | 'Good'>('');
  const [subs, setSubs] = useState<string[] | null>(null);
  const [subsPick, setSubsPick] = useState<string[]>([]);
  const [skipped, setSkipped] = useState(false);
  const [stage, setStage] = useState<Stage>({ at: 'run' });
  const started = useRef(0);

  useEffect(() => {
    started.current = Date.now();
    let live = true;
    void loadToday().then((l) => live && setLoaded(l));
    return () => {
      live = false;
    };
  }, []);

  if (!loaded) return <PageHeader title={skill.title} back backTo={`/mind/shelf/${skill.shelf}`} />;

  const tiles = pleaseTiles({ ...loaded, sick, sleepQuick, substances: subs, substancesSkipped: skipped });
  const low = tiles.filter((t) => t.state === 'low');
  const words = low.map((t) => t.word).filter(Boolean) as string[];
  const sleepTile = tiles.find((t) => t.key === 'sleep')!;

  const finish = async () => {
    const ms = elapsed(started.current);
    setStage({ at: 'done', sessionId: null });
    const id = await logSession('please', ms, true, {
      details: {
        low: low.map((t) => t.key),
        ...(sick !== null ? { sick } : {}),
        ...(sleepQuick ? { sleep: sleepQuick } : {}),
        // Optional and private. Only what was volunteered.
        ...(skipped ? { substances: 'skipped' } : subs ? { substances: subs } : {}),
      },
    }).catch(() => null);
    setStage({ at: 'done', sessionId: id });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Basics checked."
          detail={low.length ? `${low.length} running low today. Small fixes add up.` : 'The basics look covered today.'}
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'run' })}
          againLabel="Back to the check"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title={skill.title} subtitle="Running on empty?" back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <div className="mind-tags">
          <span className="mind-tag mind-tag--need">Feelings</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <p className="mind-muted">Pulled from what you've already logged today. Only what's missing gets asked.</p>
        <div className="mind-tiles">
          {tiles.map((t) => (
            <div key={t.key + t.letter} className={`mind-ptile is-${t.state}`}>
              <b>
                {t.letter} · {t.name}
              </b>
              <small>{t.detail}</small>
            </div>
          ))}
        </div>

        {sick === null && !loaded.painOnMap && (
          <div>
            <p className="mind-group">Feeling sick or hurting today?</p>
            <Options label="Feeling sick or hurting" options={[{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes' }]} value={[]} onPick={(x) => setSick(x === 'yes')} />
          </div>
        )}
        {sleepTile.state === 'unknown' && (
          <div>
            <p className="mind-group">How did you sleep?</p>
            <Options label="How did you sleep" options={['Rough', 'Okay', 'Good'].map((x) => ({ id: x, label: x }))} value={sleepQuick ? [sleepQuick] : []} onPick={(x) => setSleepQuick(x as 'Rough' | 'Okay' | 'Good')} />
          </div>
        )}
        {subs === null && !skipped && (
          <div>
            <p className="mind-group">
              Anything today that might affect your mood? <span className="mind-muted">Private, optional</span>
            </p>
            <Options
              label="Anything that might affect your mood"
              options={SUBSTANCES.map((x) => ({ id: x, label: x }))}
              value={subsPick}
              onPick={(x) => setSubsPick(x === 'None' ? ['None'] : toggleIn(subsPick.filter((y) => y !== 'None'), x))}
            />
            <div className="mind-ctrl">
              <button type="button" className="btn" onClick={() => setSubs(subsPick)} disabled={!subsPick.length}>
                Save
              </button>
              <button type="button" className="btn" onClick={() => setSkipped(true)}>
                Skip
              </button>
            </div>
          </div>
        )}

        {low.length ? (
          <>
            <p className="mind-reflect">
              {words.length ? (
                <>
                  You're running low on <b>{listWords(words)}</b> today.
                </>
              ) : (
                'Something today could be turning up the volume.'
              )}{' '}
              That can make everything feel bigger. Small fixes:
            </p>
            <div className="stack">
              {low.map((t) =>
                t.to ? (
                  <Link key={t.key} to={t.to} className="mind-opt mind-opt--link">
                    {t.fix}
                    <span>{t.name}</span>
                  </Link>
                ) : (
                  <div key={t.key} className="mind-opt">
                    {t.fix}
                    <span>{t.name}</span>
                  </div>
                ),
              )}
            </div>
          </>
        ) : (
          <p className="mind-reflect">The basics look covered today. If feelings are big anyway, that's real information too.</p>
        )}
        <button type="button" className="btn btn--primary btn--block" onClick={() => void finish()}>
          Done
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

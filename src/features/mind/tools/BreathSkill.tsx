// Long-exhale breathing and alternate nostril breathing: set up, breathe with the circle,
// then "Did that help?". Design: claude/mind-skill-long-exhale.md and mind-skill-alternate-nostril.md (project).
import { useMemo, useState } from 'react';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { Stepper } from '../../../ui/fields';
import { CUSTOM_LIMITS, DEFAULT_CUSTOM, LENGTHS, PACES, PACE_ORDER, clampCustom, nostrilPhases, phasesFor, type Custom, type PaceId } from '../breath';
import { logSession, saveSkillSettings, setVibrate } from '../data';
import { CrisisLink, Options, SkillDone, Switch, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';
import { BreathRunner } from './BreathRunner';

type Stage = { at: 'setup' } | { at: 'run'; key: number } | { at: 'done'; ms: number; completed: boolean; breaths: number; sessionId: string | null };

const isPace = (v: unknown): v is PaceId => typeof v === 'string' && v in PACES;

/** The hand picture for alternate nostril. */
function Hand() {
  return (
    <div className="mind-hand">
      <svg viewBox="0 0 92 92" aria-hidden="true">
        <circle cx="46" cy="46" r="44" style={{ fill: 'var(--surface)' }} />
        <path d="M46 14 C40 34 30 50 28 62 C27 70 34 74 40 72 C43 76 49 76 52 72 C58 74 65 70 64 62 C62 50 52 34 46 14Z" strokeWidth="2" style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)' }} />
        <ellipse cx="38" cy="66" rx="5" ry="3.2" style={{ fill: 'var(--text)' }} />
        <ellipse cx="54" cy="66" rx="5" ry="3.2" style={{ fill: 'var(--text)' }} />
      </svg>
      <p>
        Right hand up. <b>Thumb</b> closes your right side. <b>Ring finger</b> closes your left. The circle shows which side is open.
      </p>
    </div>
  );
}

export function BreathSkill({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const nostril = skill.id === 'anb';
  const saved = prefs?.skillSettings?.[skill.id] ?? {};
  const [len, setLen] = useState<number>(typeof saved.len === 'number' && LENGTHS.includes(saved.len as 1) ? saved.len : 3);
  const [pace, setPace] = useState<PaceId>(isPace(saved.pace) && !(nostril && saved.pace === 'sigh') ? saved.pace : 'std');
  const [custom, setCustom] = useState<Custom>(clampCustom({ in: saved.cin as number, hold: saved.chold as number, out: saved.cout as number }));
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const vibrate = prefs?.vibrate ?? true;
  const phases = useMemo(() => (nostril ? nostrilPhases(phasesFor(pace, custom)) : phasesFor(pace, custom)), [nostril, pace, custom]);

  const remember = (p: Record<string, string | number>) => void saveSkillSettings(skill.id, p);

  if (prefs === undefined) return <PageHeader title={skill.title} back backTo={`/mind/shelf/${skill.shelf}`} />;

  if (stage.at === 'run') {
    return (
      <>
        <PageHeader title={skill.title} />
        <BreathRunner
          key={stage.key}
          phases={phases}
          pace={pace}
          label={`${PACES[pace].name} pace`}
          totalMs={len * 60000}
          vibrate={vibrate}
          onEnd={async (ms, completed, breaths) => {
            setStage({ at: 'done', ms, completed, breaths, sessionId: null });
            const id = await logSession(skill.id, ms, completed).catch(() => null);
            setStage({ at: 'done', ms, completed, breaths, sessionId: id });
          }}
        />
      </>
    );
  }

  if (stage.at === 'done') {
    const mins = Math.round(stage.ms / 60000);
    const time = mins < 1 ? 'under a minute' : `about ${mins} min`;
    const detail =
      stage.breaths > 0 ? `${stage.breaths} slow breath${stage.breaths === 1 ? '' : 's'}, ${time}.` : `${time[0].toUpperCase()}${time.slice(1)}.`;
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Nice work.' : 'Stopping early counts too.'}
          detail={detail}
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'setup' })}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title={skill.title} subtitle={skill.blurb} back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <div className="mind-tags">
          <span className="mind-tag mind-tag--need">Calm down</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        {nostril && <Hand />}
        <div>
          <p className="mind-label">How long?</p>
          <Options
            label="How long"
            options={LENGTHS.map((l) => ({ id: String(l), label: `${l} min` }))}
            value={[String(len)]}
            onPick={(id) => {
              setLen(Number(id));
              remember({ len: Number(id) });
            }}
          />
        </div>
        <div>
          <p className="mind-label">Pace</p>
          <Options
            label="Pace"
            options={PACE_ORDER.filter((p) => !(nostril && p === 'sigh')).map((p) => ({ id: p, label: PACES[p].name, sub: PACES[p].sub }))}
            value={[pace]}
            onPick={(id) => {
              setPace(id as PaceId);
              remember({ pace: id });
            }}
          />
          <p className="mind-muted mind-small">{PACES[pace].hint}</p>
          {pace === 'custom' && (
            <div className="mind-custom">
              {(['in', 'hold', 'out'] as const).map((k) => (
                <Stepper
                  key={k}
                  label={k === 'in' ? 'In' : k === 'hold' ? 'Hold' : 'Out'}
                  value={custom[k]}
                  min={CUSTOM_LIMITS[k][0]}
                  max={CUSTOM_LIMITS[k][1]}
                  allowEmpty={false}
                  unit="sec"
                  onChange={(v) => {
                    const next = clampCustom({ ...custom, [k]: v ?? DEFAULT_CUSTOM[k] });
                    setCustom(next);
                    remember({ cin: next.in, chold: next.hold, cout: next.out });
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <Switch label="Vibrate on each switch" sub="Lets you close your eyes" on={vibrate} onChange={(on) => void setVibrate(on)} />
        <button type="button" className="btn btn--primary btn--block" onClick={() => setStage({ at: 'run', key: Date.now() })}>
          Start
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

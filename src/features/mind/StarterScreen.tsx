// The starter questions: opens the first time Mind is opened, and from "Retake starter questions".
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMindPrefs } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { STARTER_QUESTIONS, pickStarterKit, toggleAnswer, type StarterAnswers } from './starter';
import { BUILT_SKILLS, getSkill } from './skills';
import { saveStarter } from './data';
import { CrisisLink, Options } from './parts';

const SHELF_NAMES: Record<string, string> = {
  calm: 'Calm down', ride: 'Ride it out', figure: 'Figure it out', feelings: 'Feelings', people: 'People', values: 'Values',
};

export function StarterScreen() {
  const navigate = useNavigate();
  const prefs = useMindPrefs();
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<StarterAnswers>({});
  const [kit, setKit] = useState<{ skillId: string; reason: string }[] | null>(null);
  const [more, setMore] = useState<string[]>([]);
  const [heavy, setHeavy] = useState(false);

  const skip = async () => {
    // Skipping keeps any kit made before.
    await saveStarter(prefs?.starterAnswers ?? {}, prefs?.starterKit ?? []);
    navigate('/mind', { replace: true });
  };

  const showResults = () => {
    const r = pickStarterKit(answers);
    setKit(r.picks);
    setMore(r.more);
    setHeavy(r.heavy);
  };

  if (kit) {
    const exp = answers.exp?.[0];
    return (
      <>
        <PageHeader title="Your starter kit" subtitle="Here's a place to start. Swap anything out, or retake this anytime." />
        <div className="stack">
          {heavy && <CrisisLink loud />}
          {kit.map((p) => {
            const s = getSkill(p.skillId)!;
            return (
              <div key={p.skillId} className="card mind-pick">
                <div className="mind-pick__text">
                  <p className="mind-row__name">
                    {s.title} <span className="mind-soon">{SHELF_NAMES[s.shelf]}</span>
                    {!BUILT_SKILLS.has(s.id) && <span className="mind-soon">Coming soon</span>}
                  </p>
                  <p className="mind-row__sub">{s.blurb}</p>
                  <p className="mind-muted mind-small">{p.reason}</p>
                </div>
                <button
                  type="button"
                  className="btn mind-pick__x"
                  aria-label={`Remove ${s.title}`}
                  onClick={() => {
                    setKit(kit.filter((k) => k.skillId !== p.skillId));
                    setMore([p.skillId, ...more.filter((m) => m !== p.skillId)]);
                  }}
                >
                  Remove
                </button>
              </div>
            );
          })}
          {more.length > 0 && kit.length < 5 && (
            <section>
              <p className="mind-label">Add another</p>
              <Options
                label="Add another"
                options={more.map((id) => ({ id, label: getSkill(id)!.title }))}
                value={[]}
                onPick={(id) => {
                  setKit([...kit, { skillId: id, reason: 'You added this one.' }]);
                  setMore(more.filter((m) => m !== id));
                }}
              />
            </section>
          )}
          {exp === 'new' && <p className="mind-muted">We'll keep the "Why this works" notes handy for you.</p>}
          {exp === 'used' && <p className="mind-muted">You know this stuff, so we'll keep the explaining short.</p>}
          <div className="button-row">
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={async () => {
                await saveStarter(answers, kit.map((k) => k.skillId));
                navigate('/mind', { replace: true });
              }}
            >
              Pin these to Mind
            </button>
            <button
              type="button"
              className="btn btn--block"
              onClick={() => {
                setKit(null);
                setAnswers({});
                setStep(-1);
              }}
            >
              Start over
            </button>
          </div>
          <p className="mind-muted mind-small">No scores, no labels, just a place to start.</p>
        </div>
      </>
    );
  }

  if (step < 0) {
    return (
      <>
        <PageHeader title="Mind" />
        <section className="card">
          <h2 className="mind-done__head">Let's find your starter skills</h2>
          <p className="mind-muted">
            Six quick questions, about a minute. No scores, no labels. You'll get 3 to 5 skills to start with, and you can change them
            anytime.
          </p>
          <div className="button-row">
            <button type="button" className="btn btn--primary btn--block" onClick={() => setStep(0)}>
              Let's go
            </button>
            <button type="button" className="btn btn--block" onClick={skip}>
              Skip for now
            </button>
          </div>
          <CrisisLink />
        </section>
      </>
    );
  }

  const q = STARTER_QUESTIONS[step];
  const cur = answers[q.id] ?? [];
  const last = step === STARTER_QUESTIONS.length - 1;
  return (
    <>
      <PageHeader title="Find my starter skills" subtitle={`${step + 1} of ${STARTER_QUESTIONS.length}`} />
      <section className="card">
        <h2 className="mind-done__head">{q.q}</h2>
        <p className="mind-muted">{q.hint}</p>
        <Options label={q.q} options={q.options} value={cur} onPick={(id) => setAnswers({ ...answers, [q.id]: toggleAnswer(q, cur, id) })} />
        <div className="mind-ctrl">
          <button type="button" className="btn" onClick={() => setStep(step - 1)}>
            Back
          </button>
          <button type="button" className="btn btn--primary" onClick={() => (last ? showResults() : setStep(step + 1))}>
            {last ? 'See my picks' : cur.length ? 'Next' : 'Skip this one'}
          </button>
        </div>
        <button type="button" className="link-btn" onClick={skip}>
          Skip for now
        </button>
        <CrisisLink />
      </section>
      {prefs?.starterSeen && (
        <p className="mind-foot">
          <Link to="/mind">Back to Mind</Link>
        </p>
      )}
    </>
  );
}

// Mind home: Life Map on top, your starter kit, the six sections, and the journal.
import { Link, Navigate } from 'react-router-dom';
import { useMindPrefs } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { BUILT_SKILLS, SHELVES, getSkill, skillsOnShelf } from './skills';
import { CrisisLink } from './parts';

export function MindHome() {
  const prefs = useMindPrefs();
  if (prefs === undefined) return <PageHeader title="Mind" />;
  // First time in Mind: the starter questions open first.
  if (!prefs?.starterSeen) return <Navigate to="/mind/start" replace />;
  const kit = prefs.starterKit.filter((id) => getSkill(id));

  return (
    <>
      <PageHeader title="Mind" subtitle="Pick what you need right now." />
      <div className="stack">
        <Link to="/mind/s/map" className="mind-row mind-row--pinned">
          <span className="mind-row__name">Life Map</span>
          <span className="mind-row__sub">Your big picture: what matters, what gets in the way, and your move this week.</span>
        </Link>

        {kit.length > 0 && (
          <section aria-label="Your starter kit">
            <p className="mind-label">Your starter kit</p>
            <div className="mind-opts">
              {kit.map((id) => (
                <Link key={id} to={`/mind/s/${id}`} className="mind-opt mind-opt--link">
                  {getSkill(id)!.title}
                  {!BUILT_SKILLS.has(id) && <span>Coming soon</span>}
                </Link>
              ))}
            </div>
          </section>
        )}

        <nav className="mind-grid" aria-label="Skill sections">
          {SHELVES.map((s) => {
            const n = skillsOnShelf(s.id).length;
            return (
              <Link key={s.id} to={`/mind/shelf/${s.id}`} className="mind-tile">
                <b>{s.title}</b>
                <span>{s.sub}</span>
                <i>
                  {n} skill{n === 1 ? '' : 's'}
                </i>
              </Link>
            );
          })}
        </nav>

        <Link to="/mind/journal" className="mind-row mind-row--wide">
          <span className="mind-row__name">Journal</span>
          <span className="mind-row__sub">Free write, prompts, and everything you've done in the skills.</span>
        </Link>

        <p className="mind-foot">
          <Link to="/mind/start">Retake starter questions</Link> · <Link to="/settings/lock">Privacy and lock</Link>
        </p>
        <CrisisLink />
      </div>
    </>
  );
}

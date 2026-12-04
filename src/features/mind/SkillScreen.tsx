// Opens one skill by id. Skills not moved over from the preview yet show "Coming soon".
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { BUILT_SKILLS, getSkill } from './skills';
import { CrisisLink } from './parts';
import { LongExhale } from './tools/LongExhale';

export function SkillScreen() {
  const { skillId = '' } = useParams();
  const skill = getSkill(skillId);
  if (!skill) return <Navigate to="/mind" replace />;
  if (BUILT_SKILLS.has(skill.id) && skill.id === 'lx') return <LongExhale skill={skill} />;
  return (
    <>
      <PageHeader title={skill.title} subtitle={skill.kind} back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <p>{skill.blurb}</p>
        <p className="mind-muted">This one is coming soon. It's being moved over from the preview section by section.</p>
        <Link to={`/mind/shelf/${skill.shelf}`} className="btn btn--block">
          Back
        </Link>
        <CrisisLink />
      </section>
    </>
  );
}

// One Mind section: its skills, each with a one-line description.
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { BUILT_SKILLS, getShelf, skillsOnShelf } from './skills';
import { CrisisLink } from './parts';

export function ShelfScreen() {
  const { shelfId = '' } = useParams();
  const shelf = getShelf(shelfId);
  if (!shelf) return <Navigate to="/mind" replace />;
  return (
    <>
      <PageHeader title={shelf.title} subtitle={shelf.sub} back backTo="/mind" />
      <div className="stack">
        {skillsOnShelf(shelf.id).map((s) =>
          BUILT_SKILLS.has(s.id) ? (
            <Link key={s.id} to={`/mind/s/${s.id}`} className="mind-row">
              <span>
                <span className="mind-row__name">{s.title}</span>
                <span className="mind-row__sub">{s.blurb}</span>
              </span>
              <ChevronRightIcon />
            </Link>
          ) : (
            <div key={s.id} className="mind-row mind-row--soon" aria-disabled="true">
              <span>
                <span className="mind-row__name">
                  {s.title} <span className="mind-soon">Coming soon</span>
                </span>
                <span className="mind-row__sub">{s.blurb}</span>
              </span>
            </div>
          ),
        )}
        <CrisisLink />
      </div>
    </>
  );
}

import { PageHeader } from '../../ui/PageHeader';
import { ContentCard } from '../../content/ContentCard';
import { SOURCES, type SourceCategory } from '../../content/sources';

const SECTIONS: { category: SourceCategory; title: string }[] = [
  { category: 'movement', title: 'Movement and exercise' },
  { category: 'food', title: 'Food and nutrition' },
  { category: 'digestion', title: 'Bloating and digestion' },
  { category: 'sleep', title: 'Sleep' },
  { category: 'sick', title: 'Feeling sick' },
  { category: 'pain', title: 'Chronic pain' },
  { category: 'mindset', title: 'Mindset' },
];

/** Every source the app is allowed to use, with its link and license. */
export function SourcesScreen() {
  return (
    <>
      <PageHeader title="Sources" back backTo="/settings" />
      <p className="nudge sources-intro">
        Every health or fitness fact in the app comes from one of these, and shows which one.
        Tips are written in our own words, with a link back so you can read more.
      </p>
      <div className="stack">
        {SECTIONS.map(({ category, title }) => (
          <section key={category} className="stack">
            <h2 className="section-title">{title}</h2>
            {SOURCES.filter((s) => s.category === category).map((s) => (
              <ContentCard key={s.id} title={s.name} cite={{ sourceIds: [s.id] }}>
                <p>{s.use}</p>
                <p className="field__hint">License: {s.license}</p>
                {s.canFetchData && <p className="field__hint">The app can look up data from here.</p>}
              </ContentCard>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

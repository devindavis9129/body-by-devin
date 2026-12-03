import { getSource } from './sources';
import type { Citation } from './types';

/**
 * Shows "Source: NIDDK" as a tappable link, plus any required credit line.
 * Every content card must render one (ContentCard does it for you).
 */
export function SourceBadge({ sourceIds, sourceUrl, attribution }: Citation) {
  const sources = sourceIds.map((id) => getSource(id));
  if (sources.length === 0 || sources.some((s) => !s)) {
    // A fact without a valid source should never reach the screen. Make it loud in development.
    console.error('SourceBadge: missing or unknown source id', sourceIds);
    return <p className="source-badge source-badge--missing">Source missing</p>;
  }
  return (
    <div className="source-badge">
      <span>
        {sources.length > 1 ? 'Sources: ' : 'Source: '}
        {sources.map((s, i) => (
          <span key={s!.id}>
            {i > 0 && ', '}
            <a
              href={sources.length === 1 && sourceUrl ? sourceUrl : s!.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {s!.shortName}
            </a>
          </span>
        ))}
      </span>
      {attribution && <span className="source-badge__credit">{attribution}</span>}
    </div>
  );
}

import type { ReactNode } from 'react';
import { SourceBadge } from './SourceBadge';
import type { Citation } from './types';

/**
 * The card every tip, exercise, or food fact goes in. A citation is
 * required, so content can't be shown without its source.
 */
export function ContentCard({
  title,
  cite,
  children,
}: {
  title: string;
  cite: Citation;
  children: ReactNode;
}) {
  return (
    <article className="card content-card">
      <h2 className="card__title">{title}</h2>
      <div className="content-card__body">{children}</div>
      <SourceBadge {...cite} />
    </article>
  );
}

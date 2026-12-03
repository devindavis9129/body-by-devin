import type { ComponentType } from 'react';
import { PageHeader } from './PageHeader';
import type { IconProps } from './icons';

/** Placeholder screen for features that aren't built yet. */
export function ComingSoon({
  title,
  icon: Icon,
  blurb,
}: {
  title: string;
  icon: ComponentType<IconProps>;
  blurb: string;
}) {
  return (
    <>
      <PageHeader title={title} />
      <div className="coming-soon">
        <div className="coming-soon__icon">
          <Icon size={40} />
        </div>
        <h2>Coming soon</h2>
        <p>{blurb}</p>
      </div>
    </>
  );
}

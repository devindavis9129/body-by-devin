import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BackIcon } from './icons';

interface Props {
  title: string;
  subtitle?: string;
  /** Show a back arrow. Goes back in history, or to `backTo` if there is none. */
  back?: boolean;
  backTo?: string;
  /** Buttons on the right side. */
  actions?: ReactNode;
  /** Name a first-time tutorial can point at (data-tutorial). */
  tutorial?: string;
}

export function PageHeader({ title, subtitle, back, backTo = '/today', actions, tutorial }: Props) {
  const navigate = useNavigate();
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(backTo);
  };
  return (
    <header className="page-header" data-tutorial={tutorial}>
      {back && (
        <button type="button" className="icon-btn" onClick={goBack} aria-label="Go back">
          <BackIcon />
        </button>
      )}
      <div className="page-header__text">
        <h1>{title}</h1>
        {subtitle && <p className="page-header__sub">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}

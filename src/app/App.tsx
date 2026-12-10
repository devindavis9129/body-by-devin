import { useEffect } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { loadActiveRun } from '../features/move/activeRun';
import { useSettings, type ThemePreference } from '../data';
import { QuoteSetup, useDailyQuotePrefs } from '../features/daily-quote';
import { GoalSetup, listGoals, useGoals } from '../features/goals';
import { features, navItems } from './features';
import { Welcome } from './Welcome';
import { LockGate } from '../features/lock';
import { TutorialHost } from '../features/tutorials';

/** Put the chosen theme on <html> so the CSS can pick colors. */
function useApplyTheme(theme: ThemePreference | undefined) {
  useEffect(() => {
    const root = document.documentElement;
    if (!theme || theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
    const dark =
      theme === 'dark' ||
      (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#0c1a16' : '#e6f4ee');
  }, [theme]);
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Reopened mid-run after the phone closed the app? Go back to the timer (Dec 10). */
function ResumeRun() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const run = loadActiveRun();
    if (run && !pathname.startsWith('/move/run/go')) navigate(run.url, { replace: true });
    // Only on launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Main">
      {navItems.map(({ path, label, icon: Icon, alsoActiveOn = [] }) => {
        const extra = alsoActiveOn.some((p) => pathname.startsWith(p));
        return (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => `bottom-nav__item ${isActive || extra ? 'is-active' : ''}`}
          >
            <Icon size={24} />
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function Shell() {
  return (
    <div className="app">
      <ScrollToTop />
      <ResumeRun />
      <main className="app__main">
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          {features.flatMap((f) =>
            f.routes.map((r) => <Route key={`${f.id}:${r.path}`} path={r.path} element={r.element} />),
          )}
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </main>
      <BottomNav />
      <TutorialHost />
    </div>
  );
}

export function App() {
  const settings = useSettings();
  const quotePrefs = useDailyQuotePrefs();
  const goals = useGoals();
  useApplyTheme(settings?.theme);

  if (!settings || quotePrefs === undefined || goals === undefined) {
    return <div className="splash" />;
  }
  if (!settings.onboardedAt) return <Welcome />;
  // First launch setup, in order: Your goals, then quote Interests (with
  // Faith inside it). Each step shows only until it's been saved once, so
  // someone who already did the quote setup only sees Your goals.
  // Your goals is skipped while no feature has registered a goal yet.
  if (goals === null && listGoals().length > 0) {
    return <GoalSetup progress={quotePrefs === null ? { step: 1, of: 3 } : undefined} />;
  }
  if (quotePrefs === null) return <QuoteSetup />;

  // HashRouter keeps URLs like /#/today, which work on GitHub Pages and
  // inside a Capacitor app without any server setup.
  return (
    <HashRouter>
      <LockGate>
        <Shell />
      </LockGate>
    </HashRouter>
  );
}

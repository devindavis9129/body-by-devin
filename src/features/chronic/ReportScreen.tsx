// Doctor report (Dec 8, 2026): pick a range, see a one-page summary per chronic spot,
// then Print it or Save PDF / Share. Built from the same lines either way.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDailyLogs, useSettings } from '../../data';
import { todayISO } from '../../lib/dates';
import { reportLines, spotView } from './chronic';
import './chronic.css';

const RANGES = [14, 30, 90] as const;

export function ReportScreen() {
  const [params, setParams] = useSearchParams();
  const days = RANGES.includes(Number(params.get('days')) as (typeof RANGES)[number]) ? Number(params.get('days')) : 30;
  const logs = useDailyLogs();
  const settings = useSettings();
  const today = todayISO();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const report = useMemo(
    () => (logs && settings ? reportLines(settings.chronicSpots.map((s) => spotView(logs, s, today, days)), today, days) : null),
    [logs, settings, today, days],
  );

  const savePdf = async () => {
    if (!report) return;
    setBusy(true);
    setMsg('');
    try {
      const { reportPdf } = await import('./pdf');
      const blob = await reportPdf(report);
      const file = new File([blob], `pain-summary-${today}.pdf`, { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Pain summary' });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        setMsg('Saved to your downloads.');
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setMsg("Couldn't make the PDF. Try Print instead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack cp-report-page">
      <div className="cp-ranges no-print" role="radiogroup" aria-label="Report range">
        {RANGES.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={days === r} className={`cp-chip${days === r ? ' is-on' : ''}`} onClick={() => setParams({ days: String(r) })}>
            {r === 14 ? '2 weeks' : `${r} days`}
          </button>
        ))}
      </div>
      {!report ? (
        <section className="card trends-loading" aria-hidden="true" />
      ) : report.sections.length === 0 ? (
        <section className="card">
          <p className="card__hint">No chronic spots yet. Turn on Ease chronic pain and pick your spots on Today.</p>
        </section>
      ) : (
        <article className="cp-report">
          <h1>{report.title}</h1>
          <p className="cp-report__sub">{report.sub}</p>
          {report.sections.map((s) => (
            <section key={s.head}>
              <h2>{s.head}</h2>
              {s.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </section>
          ))}
          <p className="cp-report__foot">Self-reported in the Body By Devin app. Not a medical record.</p>
        </article>
      )}
      <div className="cp-report__btns no-print">
        <button type="button" className="cp-btn cp-btn--ghost" onClick={() => window.print()} disabled={!report?.sections.length}>
          Print
        </button>
        <button type="button" className="cp-btn" onClick={() => void savePdf()} disabled={busy || !report?.sections.length}>
          {busy ? 'Making PDF…' : 'Save PDF / Share'}
        </button>
      </div>
      {msg && <p className="card__hint no-print" role="status">{msg}</p>}
      <Link to="/trends" className="feel-link no-print">‹ Back to Trends</Link>
    </div>
  );
}

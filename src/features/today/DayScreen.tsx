import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { formatLongDate, friendlyDate, isValidISODate, todayISO } from '../../lib/dates';
import { DailyLogEditor, SaveIndicator } from './DailyLogEditor';
import type { SaveStatus } from './useAutoSave';

/** View and edit the log for any past day: /day/2026-12-01 */
export function DayScreen() {
  const { date = '' } = useParams();
  const [status, setStatus] = useState<SaveStatus>('idle');

  if (date === todayISO()) return <Navigate to="/today" replace />;

  if (!isValidISODate(date) || date > todayISO()) {
    return (
      <>
        <PageHeader title="Hmm" back backTo="/history" />
        <p className="empty">That day can't be logged. Pick a day from your history.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title={friendlyDate(date)} subtitle={formatLongDate(date)} back backTo="/history" />
      <div className="today-intro">
        <p className="nudge">Edits save on their own.</p>
        <SaveIndicator status={status} />
      </div>
      <DailyLogEditor key={date} date={date} onStatusChange={setStatus} />
    </>
  );
}

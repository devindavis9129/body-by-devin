// A saved workout: do it, edit it, rename it, or delete it.
import { useParams } from 'react-router-dom';
import { useSavedWorkouts } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { WorkoutEditor } from './WorkoutEditor';
import './move.css';

export function SavedWorkoutScreen() {
  const { id = '' } = useParams();
  const all = useSavedWorkouts();
  if (all === undefined) return <PageHeader title="Workout" back backTo="/move" />;
  const w = all.find((x) => x.id === id);
  if (!w) {
    return (
      <>
        <PageHeader title="Workout" back backTo="/move" />
        <p className="empty">That workout isn't here anymore.</p>
      </>
    );
  }
  return (
    <>
      <PageHeader title={w.name} subtitle="My workout" back backTo="/move" />
      <div className="stack">
        <WorkoutEditor key={w.id + w.updatedAt} initial={{ name: w.name, level: w.level, steps: w.steps }} savedId={w.id} />
      </div>
    </>
  );
}

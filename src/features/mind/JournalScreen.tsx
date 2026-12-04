// Journal: free write, prompts, "Let it go" (never saved), and cards from the skills you've done.
// No scanning of what people write (Devin, Dec 4). Design: claude/mind-journal-and-lock.md (project).
import { useEffect, useRef, useState } from 'react';
import { data, useJournalEntries, useMindSessions, type JournalEntry } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { JOURNAL_INFO, JOURNAL_MOODS, PROMPT_GROUPS, nextPrompt, sessionCard } from './journal';
import { CrisisLink, Options, WhyThisWorks } from './parts';

type Item =
  | { kind: 'entry'; id: string; at: string; title: string; text: string; mood: string; entry: JournalEntry }
  | { kind: 'skill'; id: string; at: string; title: string; text: string; mood: string };

type Draft = { id?: string; kind: 'free' | 'prompt' | 'go'; group: string; prompt: string; text: string; mood: JournalEntry['mood']; date: string };
type View = { at: 'list' } | { at: 'edit'; draft: Draft } | { at: 'view'; item: Item };

const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
};

export function JournalScreen() {
  const entries = useJournalEntries();
  const sessions = useMindSessions();
  const [view, setView] = useState<View>({ at: 'list' });
  const [filter, setFilter] = useState<'all' | 'write' | 'skill'>('all');
  const [q, setQ] = useState('');

  if (view.at === 'edit') return <Editor draft={view.draft} onClose={(saved) => setView(saved ? { at: 'view', item: toItem(saved) } : { at: 'list' })} />;
  if (view.at === 'view') return <Viewer item={view.item} onBack={() => setView({ at: 'list' })} onEdit={(e) => setView({ at: 'edit', draft: { id: e.id, kind: e.kind, group: '', prompt: e.prompt, text: e.text, mood: e.mood, date: e.date } })} />;

  const items: Item[] = [
    ...(entries ?? []).map(toItem),
    ...(sessions ?? []).flatMap((s): Item[] => {
      const c = sessionCard(s);
      return c ? [{ kind: 'skill', id: s.id, at: s.createdAt, title: c.title, text: c.text, mood: '' }] : [];
    }),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  const needle = q.trim().toLowerCase();
  const shown = items
    .filter((i) => filter === 'all' || (filter === 'skill' ? i.kind === 'skill' : i.kind === 'entry'))
    .filter((i) => !needle || `${i.title} ${i.text}`.toLowerCase().includes(needle));
  const start = (kind: Draft['kind']) => {
    const group = 'Get it out';
    setView({ at: 'edit', draft: { kind, group, prompt: kind === 'prompt' ? nextPrompt(group, '') : '', text: '', mood: '', date: todayISO() } });
  };

  return (
    <>
      <PageHeader title="Journal" subtitle="Just for you. Stays on your phone." back backTo="/mind" />
      <div className="stack">
        <div className="mind-grid mind-grid--3">
          <button type="button" className="mind-tile mind-tile--short" onClick={() => start('free')}>
            <b>Free write</b>
            <span>Blank page</span>
          </button>
          <button type="button" className="mind-tile mind-tile--short" onClick={() => start('prompt')}>
            <b>Prompt</b>
            <span>Something to start</span>
          </button>
          <button type="button" className="mind-tile mind-tile--short" onClick={() => start('go')}>
            <b>Let it go</b>
            <span>Not saved</span>
          </button>
        </div>
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your journal" aria-label="Search your journal" />
        <Options
          label="Show"
          options={[{ id: 'all', label: 'All' }, { id: 'write', label: 'My writing' }, { id: 'skill', label: 'From skills' }]}
          value={[filter]}
          onPick={(x) => setFilter(x as typeof filter)}
        />
        {entries === undefined || sessions === undefined ? null : shown.length ? (
          shown.map((i) => (
            <button key={`${i.kind}${i.id}`} type="button" className="mind-entry" onClick={() => setView({ at: 'view', item: i })}>
              <small>
                {when(i.at)} · {i.title}
                {i.mood ? ` · ${i.mood}` : ''}
              </small>
              <span>{i.text}</span>
            </button>
          ))
        ) : (
          <p className="mind-muted">{needle ? 'Nothing matches that.' : 'Nothing here yet.'}</p>
        )}
        <section className="card">
          <WhyThisWorks skill={JOURNAL_INFO} />
          <CrisisLink />
        </section>
      </div>
    </>
  );
}

function toItem(e: JournalEntry): Item {
  return { kind: 'entry', id: e.id, at: e.createdAt, title: e.kind === 'prompt' ? 'Prompt' : 'Free write', text: e.kind === 'prompt' && !e.text ? e.prompt : e.text, mood: e.mood, entry: e };
}

function Editor({ draft, onClose }: { draft: Draft; onClose: (saved?: JournalEntry) => void }) {
  const [d, setD] = useState(draft);
  const [ack, setAck] = useState(draft.kind === 'go' ? "Write whatever you need to. When you're done, let it go. Nothing gets saved." : '');
  const [fading, setFading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const go = d.kind === 'go';

  const save = async () => {
    if (go) {
      if (!d.text.trim()) return;
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setFading(true);
      timer.current = window.setTimeout(
        () => {
          setD({ ...d, text: '' });
          setFading(false);
          setAck('Gone. Nothing was saved.');
        },
        reduce ? 0 : 2500,
      );
      return;
    }
    if (!d.text.trim()) return setAck('Write something first, or tap Cancel.');
    try {
      const saved = await data.saveJournalEntry({ id: d.id, date: d.date, kind: d.kind === 'prompt' ? 'prompt' : 'free', prompt: d.kind === 'prompt' ? d.prompt : '', text: d.text, mood: d.mood });
      onClose(saved);
    } catch {
      setAck("That didn't save. Try again.");
    }
  };

  return (
    <>
      <PageHeader title={go ? 'Let it go' : d.kind === 'prompt' ? 'Prompt' : 'Free write'} subtitle={go ? 'Not saved' : undefined} />
      <section className="card">
        {d.kind === 'prompt' && (
          <>
            <Options
              label="Prompt group"
              options={Object.keys(PROMPT_GROUPS).map((g) => ({ id: g, label: g }))}
              value={d.group ? [d.group] : []}
              onPick={(g) => setD({ ...d, group: g, prompt: nextPrompt(g, d.prompt) })}
            />
            <p className="mind-prompt">{d.prompt}</p>
            <button type="button" className="link-btn" onClick={() => setD({ ...d, prompt: nextPrompt(d.group || 'Get it out', d.prompt) })}>
              New prompt
            </button>
          </>
        )}
        <textarea
          className={`input mind-jta${fading ? ' is-fading' : ''}`}
          rows={10}
          value={d.text}
          onChange={(e) => setD({ ...d, text: e.target.value })}
          placeholder={go ? 'Get it all out...' : 'Start anywhere. Tap the mic on your keyboard to talk instead.'}
          aria-label="Journal entry"
          disabled={fading}
        />
        {!go && (
          <div>
            <p className="mind-label">
              Mood <span className="mind-muted">Optional</span>
            </p>
            <Options label="Mood" options={JOURNAL_MOODS.map((m) => ({ id: m, label: m }))} value={d.mood ? [d.mood] : []} onPick={(m) => setD({ ...d, mood: d.mood === m ? '' : (m as JournalEntry['mood']) })} />
          </div>
        )}
        <p className="mind-ack">{ack}</p>
        <div className="mind-ctrl">
          <button type="button" className="btn" onClick={() => onClose()}>
            {go && ack.startsWith('Gone') ? 'Back' : 'Cancel'}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={fading}>
            {go ? 'Let it go' : 'Save'}
          </button>
        </div>
      </section>
    </>
  );
}

function Viewer({ item, onBack, onEdit }: { item: Item; onBack: () => void; onEdit: (e: JournalEntry) => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <>
      <PageHeader title={item.kind === 'skill' ? 'From a skill' : item.title} subtitle={when(item.at)} />
      <section className="card">
        <div className="mind-tags">
          <span className="mind-tag mind-tag--need">{item.kind === 'skill' ? item.title : item.title}</span>
          {item.mood && <span className="mind-tag">{item.mood}</span>}
        </div>
        {item.kind === 'entry' && item.entry.kind === 'prompt' && <p className="mind-prompt">{item.entry.prompt}</p>}
        <p className="mind-jtext">{item.text}</p>
        <div className="mind-ctrl">
          <button type="button" className="btn" onClick={onBack}>
            Back
          </button>
          {item.kind === 'entry' && (
            <button type="button" className="btn btn--primary" onClick={() => onEdit(item.entry)}>
              Edit
            </button>
          )}
        </div>
        {item.kind === 'entry' && (
          <button
            type="button"
            className="link-btn mind-danger"
            onClick={async () => {
              if (!armed) return setArmed(true);
              await data.deleteJournalEntry(item.id);
              onBack();
            }}
          >
            {armed ? 'Tap again to delete for good' : 'Delete'}
          </button>
        )}
      </section>
    </>
  );
}

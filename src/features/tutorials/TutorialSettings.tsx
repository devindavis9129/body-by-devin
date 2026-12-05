import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { data } from '../../data';
import { Card } from '../../ui/fields';
import { TUTORIALS } from './tutorials';

/** Settings card: replay all the tab tutorials, or just one. */
export function TutorialSettings() {
  const navigate = useNavigate();
  const [note, setNote] = useState('');

  const replayAll = async () => {
    await data.updateSettings({ tutorialsSeen: {} });
    setNote("Done. Each tab's tour shows again next time you open it.");
  };

  const replayOne = async (id: string, path: string) => {
    const { tutorialsSeen = {} } = await data.getSettings();
    const rest = { ...tutorialsSeen };
    delete rest[id];
    await data.updateSettings({ tutorialsSeen: rest });
    navigate(path);
  };

  return (
    <Card title="Tutorials" hint="Replay the quick tours you saw the first time you opened each tab.">
      <button type="button" className="btn" onClick={replayAll}>
        Replay all tutorials
      </button>
      {note && (
        <p className="notice notice--ok" role="status">
          {note}
        </p>
      )}
      <div className="button-row">
        {TUTORIALS.map((t) => (
          <button key={t.id} type="button" className="btn" onClick={() => replayOne(t.id, t.path)}>
            {t.label}
          </button>
        ))}
      </div>
    </Card>
  );
}

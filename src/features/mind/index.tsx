import type { FeatureManifest } from '../../app/featureTypes';
import { MindIcon } from '../../ui/icons';
import { MindTheme } from './MindTheme';
import { MindHome } from './MindHome';
import { ShelfScreen } from './ShelfScreen';
import { SkillScreen } from './SkillScreen';
import { StarterScreen } from './StarterScreen';
import { JournalScreen } from './JournalScreen';

// The Mind tab: coping skills (DBT, CBT, ACT, mindfulness). Specs: claude/mind-tab-spec.md in the project.
export const mindFeature: FeatureManifest = {
  id: 'mind',
  title: 'Mind',
  nav: { label: 'Mind', icon: MindIcon, path: '/mind', order: 50 },
  routes: [
    { path: '/mind', element: <MindTheme><MindHome /></MindTheme> },
    { path: '/mind/start', element: <MindTheme><StarterScreen /></MindTheme> },
    { path: '/mind/shelf/:shelfId', element: <MindTheme><ShelfScreen /></MindTheme> },
    { path: '/mind/s/:skillId', element: <MindTheme><SkillScreen /></MindTheme> },
    { path: '/mind/journal', element: <MindTheme><JournalScreen /></MindTheme> },
  ],
};

// Opens one skill by id. Skills not moved over from the preview yet show "Coming soon".
import type { ComponentType } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { BUILT_SKILLS, getSkill, type Skill } from './skills';
import { CrisisLink } from './parts';
import { useMindPrefs, type MindPrefsRecord } from '../../data';
import { BodyScan } from './tools/BodyScan';
import { BreathSkill } from './tools/BreathSkill';
import { DroppingAnchor } from './tools/DroppingAnchor';
import { Grounding } from './tools/Grounding';
import { Accepts } from './tools/Accepts';
import { RadicalAcceptance } from './tools/RadicalAcceptance';
import { Stop } from './tools/Stop';
import { Tipp } from './tools/Tipp';
import { UrgeSurfing } from './tools/UrgeSurfing';
import { Chain } from './tools/Chain';
import { Facts } from './tools/Facts';
import { Solve } from './tools/Solve';
import { ThoughtRecord, TrapsDeck } from './tools/ThoughtRecord';
import { Abc } from './tools/Abc';
import { NameEmotion } from './tools/NameEmotion';
import { OppositeAction } from './tools/OppositeAction';
import { Please } from './tools/Please';
import { BothAndTool, WiseMind } from './tools/WiseMind';
import { PlanConversation, QuickCheck } from './tools/Talk';
import { LifeMapTool } from './tools/LifeMapTool';

/** Each skill screen gets Mind settings as they were when it opened, so setup starts with your last picks. */
export type ToolProps = { skill: Skill; initial: MindPrefsRecord | null };

const TOOLS: Record<string, ComponentType<ToolProps>> = {
  lx: BreathSkill,
  anb: BreathSkill,
  g: Grounding,
  bs: BodyScan,
  da: DroppingAnchor,
  stop: Stop,
  tipp: Tipp,
  acc: Accepts,
  ra: RadicalAcceptance,
  urge: UrgeSurfing,
  solve: Solve,
  chain: Chain,
  facts: Facts,
  tr: ThoughtRecord,
  traps: TrapsDeck,
  name: NameEmotion,
  opp: OppositeAction,
  please: Please,
  abc: Abc,
  wm: WiseMind,
  ba: BothAndTool,
  talk: PlanConversation,
  give: QuickCheck,
  fast: QuickCheck,
  map: LifeMapTool,
};

export function SkillScreen() {
  const { skillId = '' } = useParams();
  const skill = getSkill(skillId);
  const prefs = useMindPrefs();
  if (!skill) return <Navigate to="/mind" replace />;
  // Wait for Mind settings so each skill opens with your last picks.
  if (prefs === undefined) return <PageHeader title={skill.title} back backTo={`/mind/shelf/${skill.shelf}`} />;
  if (BUILT_SKILLS.has(skill.id)) {
    const Tool = TOOLS[skill.id];
    if (Tool) return <Tool key={skill.id} skill={skill} initial={prefs} />;
  }
  return (
    <>
      <PageHeader title={skill.title} subtitle={skill.kind} back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <p>{skill.blurb}</p>
        <p className="mind-muted">This one is coming soon. It's being moved over from the preview section by section.</p>
        <Link to={`/mind/shelf/${skill.shelf}`} className="btn btn--block">
          Back
        </Link>
        <CrisisLink />
      </section>
    </>
  );
}

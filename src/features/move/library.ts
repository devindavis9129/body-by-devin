// Move library: every move and routine the Move tab offers.
//
// Written in-house, in the app's own words. Form cues and levels were
// checked against the ACE Exercise Library and wger (see claude/trusted-sources.md).
// Nothing here is copied from either source. To tweak a routine, edit its
// steps below; to add a swap option, add a move with the right `area`.
import type { BodyPartId, DayLevel, ZoneId } from '../../data';
import type { Citation } from '../../content/types';

export type MoveKind = 'stretch' | 'strength';
export type Equipment = 'none' | 'band' | 'dumbbells' | 'gym';

/** Areas used to group swap options. */
export type MoveArea =
  | 'hips' | 'glutes' | 'legs' | 'core' | 'lower-back'
  | 'shoulders' | 'upper-back' | 'chest' | 'arms' | 'neck';

export const AREA_LABELS: Record<MoveArea, string> = {
  hips: 'Hips',
  glutes: 'Glutes',
  legs: 'Legs',
  core: 'Core',
  'lower-back': 'Lower back',
  shoulders: 'Shoulders',
  'upper-back': 'Upper back',
  chest: 'Chest',
  arms: 'Arms',
  neck: 'Neck',
};

/** Order the area chips show in (hips and shoulders first). */
export const AREA_ORDER: MoveArea[] = [
  'hips', 'shoulders', 'glutes', 'upper-back', 'core', 'lower-back', 'legs', 'chest', 'arms', 'neck',
];

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: 'No equipment',
  band: 'Band',
  dumbbells: 'Dumbbells',
  gym: 'Gym',
};

export interface Move {
  id: string;
  name: string;
  /** Stretch logs as Stretch on Today; strength logs as Weights. */
  kind: MoveKind;
  /** Where it shows up as a swap option. */
  area: MoveArea;
  /** What it works or stretches (used for Today and the body map). */
  parts: BodyPartId[];
  equipment: Equipment;
  /** A dose to use when it's swapped into a routine. */
  dose: string;
  /** "How to": 2 or 3 short form tips. */
  howTo: string[];
  /** 0 = easier (fits a floor day), 1 = medium, 2 = harder (ceiling only). */
  difficulty: Difficulty;
}

export type Difficulty = 0 | 1 | 2;

/**
 * Moves that aren't the default difficulty. Default: stretches are easier (0),
 * strength moves are medium (1). Change a move's level here.
 */
const DIFFICULTY: Record<string, Difficulty> = {
  // Easier strength moves
  'glute-bridge': 0, clamshell: 0, 'side-leg-raise': 0, 'fire-hydrant': 0, 'bodyweight-squat': 0,
  'calf-raise': 0, 'dead-bug': 0, 'bird-dog': 0, 'chin-tuck': 0, 'scap-push-up': 0, 'incline-push-up': 0,
  ytw: 0, 'band-pull-apart': 0, 'band-external-rotation': 0, 'towel-squeeze': 0, 'neck-isometric': 0,
  superman: 0, 'prone-lat-pull': 0, 'seated-calf-raise': 0, 'standing-oblique-crunch': 0, 'band-curl': 0,
  // Medium stretches
  pigeon: 1, 'couch-stretch': 1, 'sleeper-stretch': 1, 'frog-stretch': 1, 'downward-dog': 1,
  // Harder strength moves
  'split-squat': 2, 'hip-thrust': 2, rdl: 2, 'overhead-press': 2, 'hip-airplane': 2, 'single-leg-calf-raise': 2,
};

export const LIBRARY_CITATION: Citation = { sourceIds: ['ace', 'wger'] };

/**
 * What to search wger for, when the move's own name won't find it.
 * Everything else searches by name (without anything in parentheses).
 */
const WGER_TERMS: Record<string, string> = {
  'glute-bridge': 'glute bridge', 'single-leg-bridge': 'single leg glute bridge', 'bodyweight-squat': 'squat',
  'push-up': 'push up', 'incline-push-up': 'incline push up', rdl: 'romanian deadlift', 'bicep-curl': 'biceps curl',
  'dumbbell-row': 'dumbbell row', 'lat-pulldown': 'lat pulldown', 'overhead-press': 'shoulder press',
  'lateral-raise': 'lateral raise', 'face-pull': 'face pull', 'hip-thrust': 'hip thrust',
  'split-squat': 'bulgarian split squat', 'calf-raise': 'calf raise', 'single-leg-calf-raise': 'calf raise',
  'seated-calf-raise': 'seated calf raise', 'reverse-lunge': 'lunge', 'lateral-lunge': 'side lunge',
  'step-up': 'step up', 'tricep-extension': 'triceps extension', 'chair-dip': 'bench dips',
  'dumbbell-press': 'dumbbell bench press', 'hammer-curl': 'hammer curl', shrug: 'shrug', superman: 'superman',
  'back-extension': 'hyperextension', 'farmer-carry': 'farmer walk', 'suitcase-carry': 'farmer walk',
  'wrist-curl': 'wrist curl', 'pallof-press': 'pallof press', clamshell: 'clamshell', 'band-pull-apart': 'band pull apart',
  'band-row': 'band row', 'band-curl': 'band curl', 'cuban-press': 'cuban press', 'goblet-squat': 'goblet squat',
  'hip-abduction-machine': 'hip abduction', 'band-walk': 'lateral band walk', 'ytw': 'prone y raise',
  'doorframe-row': 'inverted row', 'prone-lat-pull': 'prone', 'scap-push-up': 'scapula push up',
  'band-external-rotation': 'external rotation', 'cossack-squat': 'cossack squat', 'standing-oblique-crunch': 'oblique crunch',
};

/** The wger search term for a move. */
export function wgerTerm(mv: Pick<Move, 'id' | 'name'>): string {
  return WGER_TERMS[mv.id] ?? mv.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
}

const m = (
  id: string,
  name: string,
  kind: MoveKind,
  area: MoveArea,
  parts: BodyPartId[],
  equipment: Equipment,
  dose: string,
  howTo: string[],
): Move => ({ id, name, kind, area, parts, equipment, dose, howTo, difficulty: DIFFICULTY[id] ?? (kind === 'stretch' ? 0 : 1) });

export const MOVES: Move[] = [
  // ---------- Hips ----------
  m('hip-circles', 'Hip circles', 'stretch', 'hips', ['hips'], 'none', '1 min', [
    'Stand with feet hip-width apart and hands on your hips.',
    'Draw slow, big circles with your hips. Switch directions halfway.',
  ]),
  m('figure-4', 'Figure-4 stretch', 'stretch', 'hips', ['hips', 'glutes'], 'none', '1 min each side', [
    'Lie on your back and cross one ankle over the other knee.',
    'Pull the bottom thigh toward your chest until you feel it in the outer hip.',
    'Keep your head and shoulders relaxed on the floor.',
  ]),
  m('butterfly', 'Butterfly stretch', 'stretch', 'hips', ['hips'], 'none', '1 min', [
    'Sit tall with the soles of your feet together.',
    'Let your knees drop toward the floor. No bouncing.',
  ]),
  m('ninety-ninety', '90/90 switches', 'stretch', 'hips', ['hips', 'glutes'], 'none', '2 x 8', [
    'Sit with both knees bent: one leg in front of you, one out to the side.',
    'Keeping your feet down, rotate both knees over to the other side.',
    'Lean back on your hands at first. Sit taller as it gets easier.',
  ]),
  m('hip-flexor-stretch', 'Half-kneeling hip flexor stretch', 'stretch', 'hips', ['hips', 'quads'], 'none', '1 min each side', [
    'Kneel on one knee (pad under it), other foot flat in front.',
    'Squeeze the glute on the kneeling side and shift forward a little.',
    'Stay tall. Don\'t arch your lower back to get more stretch.',
  ]),
  m('frog-stretch', 'Frog stretch', 'stretch', 'hips', ['hips'], 'none', '1 min', [
    'Start on hands and knees, then slide your knees wide.',
    'Ease your hips back until you feel your inner thighs. Stop at a gentle stretch.',
  ]),
  m('pigeon', 'Pigeon stretch', 'stretch', 'hips', ['hips', 'glutes'], 'none', '1 min each side', [
    'From hands and knees, bring one knee forward behind your wrist.',
    'Slide the back leg straight behind you. Put a pillow under your hip if it doesn\'t reach the floor.',
    'If your knee complains, use the figure-4 stretch instead.',
  ]),
  m('couch-stretch', 'Couch stretch', 'stretch', 'hips', ['hips', 'quads'], 'none', '1 min each side', [
    'Kneel with your back shin up against a couch or wall, other foot in front.',
    'Squeeze your glute and slowly bring your torso upright.',
    'It\'s a strong stretch. Back off if your knee feels pinched.',
  ]),
  m('cossack-squat', 'Cossack squat (hold a chair)', 'strength', 'hips', ['hips', 'quads', 'glutes'], 'none', '2 x 6 each side', [
    'Stand wide, holding a chair or counter for balance.',
    'Shift to one side and bend that knee while the other leg stays straight, toes up.',
    'Only go as low as feels good, then push back to the middle.',
  ]),
  m('lateral-lunge', 'Side lunge', 'strength', 'hips', ['hips', 'glutes', 'quads'], 'none', '2 x 8 each side', [
    'Step out wide to one side, sit your hips back, and bend that knee.',
    'Keep the other leg straight and your chest up. Push back to start.',
  ]),
  m('hip-airplane', 'Supported hip airplane', 'strength', 'hips', ['hips', 'glutes'], 'none', '2 x 5 each side', [
    'Hold a counter, stand on one leg, and hinge forward a little.',
    'Slowly rotate your hips open, then closed, keeping the standing knee soft.',
  ]),

  // ---------- Glutes ----------
  m('glute-bridge', 'Glute bridge', 'strength', 'glutes', ['glutes', 'hamstrings'], 'none', '3 x 12', [
    'Lie on your back, knees bent, feet flat.',
    'Squeeze your glutes and lift your hips until your body makes a straight line.',
    'Pause at the top, lower slowly. Don\'t push from your lower back.',
  ]),
  m('single-leg-bridge', 'Single-leg bridge', 'strength', 'glutes', ['glutes', 'hamstrings'], 'none', '2 x 8 each side', [
    'Set up like a glute bridge, then lift one foot off the floor.',
    'Push through the planted heel and keep your hips level.',
  ]),
  m('clamshell', 'Clamshell', 'strength', 'glutes', ['glutes', 'hips'], 'none', '2 x 12 each side', [
    'Lie on your side, knees bent, feet together.',
    'Keep your feet touching and lift the top knee without rolling your hips back.',
    'Add a band above your knees to make it harder.',
  ]),
  m('side-leg-raise', 'Side-lying leg raise', 'strength', 'glutes', ['glutes', 'hips'], 'none', '2 x 10 each side', [
    'Lie on your side with your bottom knee bent.',
    'Lift the straight top leg a little behind you, toes pointing forward. Lower slowly.',
  ]),
  m('fire-hydrant', 'Fire hydrant', 'strength', 'glutes', ['glutes', 'hips'], 'none', '2 x 10 each side', [
    'On hands and knees, keep your back flat.',
    'Lift one bent knee out to the side without leaning away from it.',
  ]),
  m('band-walk', 'Band side walk', 'strength', 'glutes', ['glutes', 'hips'], 'band', '3 x 10 steps each way', [
    'Put a band above your knees or around your ankles and bend your knees a little.',
    'Step sideways, keeping tension on the band and your toes forward.',
  ]),
  m('hip-thrust', 'Hip thrust', 'strength', 'glutes', ['glutes', 'hamstrings'], 'gym', '3 x 10', [
    'Upper back on a bench, feet flat, weight across your hips (use a pad).',
    'Tuck your chin, push through your heels, and lift until your hips are level.',
    'Squeeze at the top. Lower with control.',
  ]),
  m('hip-abduction-machine', 'Hip abduction machine', 'strength', 'glutes', ['glutes', 'hips'], 'gym', '3 x 12', [
    'Sit tall with the pads on the outside of your knees.',
    'Press your knees out, pause, and come back slowly.',
  ]),

  // ---------- Legs ----------
  m('bodyweight-squat', 'Bodyweight squat', 'strength', 'legs', ['quads', 'glutes'], 'none', '3 x 10', [
    'Feet about shoulder-width, toes turned out a little.',
    'Sit your hips back and down, knees tracking over your toes.',
    'Go to a chair at first if you want a target.',
  ]),
  m('goblet-squat', 'Goblet squat', 'strength', 'legs', ['quads', 'glutes'], 'dumbbells', '3 x 10', [
    'Hold one dumbbell at your chest, elbows pointing down.',
    'Squat down between your knees, chest up, then stand back up.',
  ]),
  m('reverse-lunge', 'Reverse lunge', 'strength', 'legs', ['quads', 'glutes'], 'none', '3 x 8 each side', [
    'Step one foot back and lower until both knees are bent.',
    'Push through the front heel to come back up. Hold a wall if you need balance.',
  ]),
  m('split-squat', 'Bulgarian split squat', 'strength', 'legs', ['quads', 'glutes'], 'none', '3 x 8 each side', [
    'Back foot up on a bench or couch, front foot out in front.',
    'Lower straight down, then push up through the front foot.',
    'Hold dumbbells to make it harder.',
  ]),
  m('step-up', 'Step-up', 'strength', 'legs', ['quads', 'glutes'], 'none', '2 x 10 each side', [
    'Use a sturdy step or bench.',
    'Push through the top foot to stand up. Step down slowly.',
  ]),
  m('rdl', 'Romanian deadlift', 'strength', 'legs', ['hamstrings', 'glutes', 'lower-back'], 'dumbbells', '3 x 10', [
    'Hold weights in front of your thighs, knees soft.',
    'Push your hips back and slide the weights down your legs, back flat.',
    'Stop when you feel your hamstrings, then stand back up.',
  ]),
  m('calf-raise', 'Calf raise', 'strength', 'legs', ['calves'], 'none', '3 x 15', [
    'Stand near a wall for balance.',
    'Rise up onto the balls of your feet, pause, and lower slowly.',
  ]),
  m('hamstring-stretch', 'Lying hamstring stretch', 'stretch', 'legs', ['hamstrings'], 'none', '1 min each side', [
    'Lie on your back and loop a towel or strap around one foot.',
    'Raise the straight leg until you feel the back of your thigh. Keep the other leg relaxed.',
  ]),
  m('quad-stretch', 'Standing quad stretch', 'stretch', 'legs', ['quads'], 'none', '1 min each side', [
    'Hold a wall, bend one knee, and hold that foot behind you.',
    'Keep your knees together and tuck your hips a little.',
  ]),
  m('calf-stretch', 'Wall calf stretch', 'stretch', 'legs', ['calves'], 'none', '1 min each side', [
    'Hands on a wall, one foot back with the heel down.',
    'Lean in until you feel the back calf. Bend the back knee a bit to change the spot.',
  ]),

  // ---------- Core ----------
  m('dead-bug', 'Dead bug', 'strength', 'core', ['abs'], 'none', '2 x 8 each side', [
    'Lie on your back, arms up, knees bent over your hips.',
    'Press your lower back into the floor and slowly reach the opposite arm and leg out.',
    'Bring them back and switch. Slow beats fast here.',
  ]),
  m('bird-dog', 'Bird dog', 'strength', 'core', ['abs', 'lower-back', 'glutes'], 'none', '2 x 8 each side', [
    'On hands and knees, back flat.',
    'Reach one arm forward and the opposite leg back without tipping your hips.',
  ]),
  m('plank', 'Plank', 'strength', 'core', ['abs', 'shoulders'], 'none', '3 x 20 sec', [
    'Forearms on the floor, body in a straight line from head to heels.',
    'Squeeze your glutes and breathe. Drop to your knees to make it easier.',
  ]),
  m('side-plank', 'Side plank', 'strength', 'core', ['obliques'], 'none', '2 x 20 sec each side', [
    'On one forearm, stack your feet or drop the bottom knee.',
    'Lift your hips so your body is straight. Don\'t let them sag.',
  ]),
  m('pallof-press', 'Pallof press', 'strength', 'core', ['abs', 'obliques'], 'band', '2 x 10 each side', [
    'Anchor a band at chest height and stand sideways to it.',
    'Hold the band at your chest and press it straight out without letting it twist you.',
  ]),

  // ---------- Lower back ----------
  m('cat-cow', 'Cat-cow', 'stretch', 'lower-back', ['lower-back', 'upper-back'], 'none', '1 min', [
    'On hands and knees, slowly round your back up, then let it dip down.',
    'Move with your breath and stay in a comfortable range.',
  ]),
  m('childs-pose', 'Child\'s pose', 'stretch', 'lower-back', ['lower-back', 'lats', 'hips'], 'none', '1 to 2 min', [
    'Kneel, sit back toward your heels, and walk your hands forward.',
    'Let your forehead rest on the floor or a pillow. Breathe slowly.',
  ]),
  m('knees-to-chest', 'Knees to chest', 'stretch', 'lower-back', ['lower-back', 'glutes'], 'none', '1 min', [
    'Lie on your back and hug both knees toward your chest.',
    'Rock gently side to side if it feels good.',
  ]),
  m('supine-twist', 'Lying twist', 'stretch', 'lower-back', ['lower-back', 'obliques'], 'none', '1 min each side', [
    'Lie on your back, knees bent, and let both knees fall to one side.',
    'Keep your shoulders down and look the other way if your neck is okay with it.',
  ]),

  // ---------- Shoulders ----------
  m('arm-circles', 'Arm circles', 'stretch', 'shoulders', ['shoulders'], 'none', '1 min', [
    'Arms out to the sides. Start with small circles and make them bigger.',
    'Switch directions halfway.',
  ]),
  m('wall-slides', 'Wall slides', 'stretch', 'shoulders', ['shoulders', 'upper-back'], 'none', '2 x 10', [
    'Stand with your back to a wall, elbows bent like goalposts.',
    'Slide your arms up the wall as far as you can keep contact, then back down.',
    'Keep your ribs down. Small range is fine.',
  ]),
  m('cross-body-stretch', 'Cross-body shoulder stretch', 'stretch', 'shoulders', ['shoulders'], 'none', '1 min each side', [
    'Bring one arm across your chest.',
    'Hold it above the elbow with the other hand and pull gently. Keep your shoulder down.',
  ]),
  m('sleeper-stretch', 'Sleeper stretch', 'stretch', 'shoulders', ['shoulders'], 'none', '1 min each side', [
    'Lie on one side with that arm out in front, elbow bent up.',
    'Use the other hand to ease the forearm down toward the floor. Gentle only. Stop if it pinches.',
  ]),
  m('band-pull-apart', 'Band pull-aparts', 'strength', 'shoulders', ['shoulders', 'upper-back'], 'band', '3 x 15', [
    'Hold a band in front of you at shoulder height, arms straight.',
    'Pull it apart until it touches your chest, squeezing your shoulder blades.',
  ]),
  m('band-external-rotation', 'Band external rotation', 'strength', 'shoulders', ['shoulders'], 'band', '2 x 12 each side', [
    'Anchor a band at elbow height. Elbow at your side, bent 90 degrees.',
    'Rotate your forearm out away from your belly, then back slowly.',
    'A rolled towel under the elbow helps keep it in place.',
  ]),
  m('cuban-press', 'Cuban press', 'strength', 'shoulders', ['shoulders', 'upper-back'], 'dumbbells', '2 x 10', [
    'Use light weights. Raise your elbows out to shoulder height.',
    'Rotate your forearms up until they point to the ceiling, then press overhead.',
    'Reverse it slowly. This one is about control, not weight.',
  ]),
  m('face-pull', 'Face pull', 'strength', 'shoulders', ['shoulders', 'upper-back'], 'gym', '3 x 12', [
    'Set a rope on a cable at face height (or use a band).',
    'Pull toward your face, elbows high, ending with your hands beside your ears.',
  ]),
  m('ytw', 'Lying Y-T-W raises', 'strength', 'shoulders', ['shoulders', 'upper-back'], 'none', '2 x 6 each letter', [
    'Lie face down, forehead on a towel.',
    'Lift your arms into a Y, then a T, then a W, squeezing your shoulder blades. No weight needed.',
  ]),
  m('lateral-raise', 'Lateral raise', 'strength', 'shoulders', ['shoulders'], 'dumbbells', '2 x 12', [
    'Light weights at your sides, slight bend in the elbows.',
    'Raise your arms out to shoulder height, then lower slowly.',
  ]),
  m('overhead-press', 'Overhead press', 'strength', 'shoulders', ['shoulders', 'triceps'], 'dumbbells', '3 x 8', [
    'Hold weights at shoulder height, ribs down, glutes tight.',
    'Press straight up, then lower back to your shoulders.',
  ]),
  m('scap-push-up', 'Scap push-up', 'strength', 'shoulders', ['shoulders', 'chest'], 'none', '2 x 10', [
    'In a plank or on your knees, keep your arms straight.',
    'Let your chest sink between your shoulder blades, then push the floor away.',
  ]),

  // ---------- Upper back ----------
  m('thread-the-needle', 'Thread the needle', 'stretch', 'upper-back', ['upper-back', 'shoulders'], 'none', '1 min each side', [
    'On hands and knees, slide one arm under your body along the floor.',
    'Let that shoulder and the side of your head rest down. Breathe into the upper back.',
  ]),
  m('open-book', 'Open book', 'stretch', 'upper-back', ['upper-back', 'chest'], 'none', '2 x 8 each side', [
    'Lie on your side, knees bent, arms straight out in front.',
    'Open the top arm across your body toward the floor behind you, following it with your eyes.',
  ]),
  m('side-reach', 'Child\'s pose side reach', 'stretch', 'upper-back', ['lats'], 'none', '1 min each side', [
    'From child\'s pose, walk both hands over to one side.',
    'Feel the stretch along the opposite side of your back.',
  ]),
  m('band-row', 'Band row', 'strength', 'upper-back', ['upper-back', 'lats', 'biceps'], 'band', '3 x 12', [
    'Anchor a band at chest height and step back until it\'s tight.',
    'Pull your elbows back past your ribs, squeezing your shoulder blades together.',
  ]),
  m('dumbbell-row', 'One-arm dumbbell row', 'strength', 'upper-back', ['upper-back', 'lats', 'biceps'], 'dumbbells', '3 x 10 each side', [
    'One hand and knee on a bench, back flat.',
    'Pull the weight toward your hip, then lower it all the way.',
  ]),
  m('doorframe-row', 'Doorframe row', 'strength', 'upper-back', ['lats', 'upper-back', 'biceps'], 'none', '3 x 10', [
    'Hold both sides of a sturdy doorframe at chest height, feet close to the door.',
    'Lean back with straight arms, then pull your chest toward the frame. Walk your feet back to make it harder.',
  ]),
  m('prone-lat-pull', 'Lying lat pull', 'strength', 'upper-back', ['lats', 'upper-back'], 'none', '2 x 10', [
    'Lie face down, arms reaching overhead, forehead on a towel.',
    'Lift your arms a little and pull your elbows down to your sides like a pull-down, then reach back out.',
  ]),
  m('lat-pulldown', 'Lat pulldown', 'strength', 'upper-back', ['lats', 'upper-back', 'biceps'], 'gym', '3 x 10', [
    'Grip a bit wider than your shoulders, chest up.',
    'Pull the bar to your upper chest, then let it rise with control.',
  ]),

  // ---------- Chest ----------
  m('doorway-stretch', 'Doorway chest stretch', 'stretch', 'chest', ['chest', 'shoulders'], 'none', '1 min', [
    'Forearms on the sides of a doorway, elbows at shoulder height.',
    'Step through slowly until you feel your chest. Don\'t force it.',
  ]),
  m('incline-push-up', 'Incline push-up', 'strength', 'chest', ['chest', 'triceps', 'shoulders'], 'none', '2 x 8', [
    'Hands on a counter or bench, body straight.',
    'Lower your chest toward it, elbows angled back a little, then push away.',
  ]),
  m('push-up', 'Push-up', 'strength', 'chest', ['chest', 'triceps', 'shoulders'], 'none', '3 x 8', [
    'Hands under your shoulders, body in a straight line (knees down is fine).',
    'Lower your chest toward the floor, then push back up.',
  ]),
  m('dumbbell-press', 'Dumbbell bench press', 'strength', 'chest', ['chest', 'triceps', 'shoulders'], 'dumbbells', '3 x 10', [
    'Lie on a bench, weights at the sides of your chest.',
    'Press up until your arms are straight, then lower with control.',
  ]),

  // ---------- Arms ----------
  m('bicep-curl', 'Bicep curl', 'strength', 'arms', ['biceps'], 'dumbbells', '3 x 10', [
    'Elbows at your sides, palms forward.',
    'Curl the weights up without swinging, then lower slowly.',
  ]),
  m('chair-dip', 'Chair dip', 'strength', 'arms', ['triceps', 'chest'], 'none', '2 x 8', [
    'Hands on the edge of a sturdy chair, feet out in front.',
    'Bend your elbows to lower a little, then press back up. Keep it shallow if your shoulders complain.',
  ]),
  m('tricep-extension', 'Overhead tricep extension', 'strength', 'arms', ['triceps'], 'dumbbells', '2 x 12', [
    'Hold one dumbbell overhead with both hands.',
    'Bend your elbows to lower it behind your head, then straighten your arms.',
  ]),
  m('wrist-stretch', 'Forearm stretch', 'stretch', 'arms', ['forearms'], 'none', '1 min', [
    'Arm straight out, palm up. Gently pull your fingers down with the other hand.',
    'Then flip your palm down and repeat.',
  ]),

  // ---------- Neck ----------
  m('chin-tuck', 'Chin tucks', 'strength', 'neck', ['neck'], 'none', '2 x 10', [
    'Sit or stand tall. Slide your chin straight back, making a double chin.',
    'Hold a second and relax. Keep your eyes level.',
  ]),
  m('neck-half-circles', 'Neck half circles', 'stretch', 'neck', ['neck'], 'none', '1 min', [
    'Drop your chin toward your chest.',
    'Slowly roll one ear toward a shoulder, back through the middle, then to the other side. Skip tipping your head back.',
  ]),
  m('shoulder-rolls', 'Shoulder rolls', 'stretch', 'neck', ['neck', 'shoulders'], 'none', '1 min', [
    'Lift your shoulders toward your ears, roll them back, and let them drop.',
    'Go slow. Switch to rolling forward halfway.',
  ]),
  m('neck-side-stretch', 'Neck side stretch', 'stretch', 'neck', ['neck', 'shoulders'], 'none', '30 sec each side', [
    'Sit tall and tip one ear toward your shoulder.',
    'Let the other shoulder relax down. Gentle, no pulling on your head.',
  ]),

  // ---------- More options (so every body part has at least 3 strength moves) ----------
  m('hammer-curl', 'Hammer curl', 'strength', 'arms', ['biceps', 'forearms'], 'dumbbells', '3 x 10', [
    'Hold the weights with palms facing each other, elbows at your sides.',
    'Curl up without swinging, then lower slowly.',
  ]),
  m('band-curl', 'Band curl', 'strength', 'arms', ['biceps'], 'band', '3 x 12', [
    'Stand on the middle of a band and hold the ends, palms forward.',
    'Curl your hands up toward your shoulders, then lower with control.',
  ]),
  m('towel-squeeze', 'Towel wring', 'strength', 'arms', ['forearms'], 'none', '2 x 20 sec', [
    'Roll up a towel and hold it with both hands like a handlebar.',
    'Twist your hands in opposite directions as hard as is comfortable, then switch.',
  ]),
  m('farmer-carry', 'Farmer carry', 'strength', 'arms', ['forearms', 'upper-back', 'abs'], 'dumbbells', '3 x 30 sec walk', [
    'Hold a heavy dumbbell in each hand, shoulders back.',
    'Walk tall with short steps. Set them down before your grip gives out.',
  ]),
  m('wrist-curl', 'Wrist curl', 'strength', 'arms', ['forearms'], 'dumbbells', '2 x 15', [
    'Rest your forearms on your thighs, palms up, a light weight in each hand.',
    'Curl just your wrists up, then lower slowly. Flip palms down for the other side.',
  ]),
  m('suitcase-carry', 'Suitcase carry', 'strength', 'core', ['obliques', 'forearms'], 'dumbbells', '2 x 30 sec each side', [
    'Hold one heavy dumbbell at your side like a suitcase.',
    'Walk without leaning toward the weight. Switch hands.',
  ]),
  m('standing-oblique-crunch', 'Standing side crunch', 'strength', 'core', ['obliques'], 'none', '2 x 10 each side', [
    'Hands behind your head, stand tall.',
    'Lift one knee out to the side as you bring that elbow down to meet it.',
  ]),
  m('superman', 'Superman', 'strength', 'lower-back', ['lower-back', 'glutes', 'upper-back'], 'none', '2 x 8', [
    'Lie face down, arms reaching forward.',
    'Lift your arms, chest, and legs a little off the floor, hold 2 seconds, and lower. Keep your neck long.',
  ]),
  m('back-extension', 'Back extension', 'strength', 'lower-back', ['lower-back', 'glutes', 'hamstrings'], 'gym', '3 x 10', [
    'Set the pad just below your hips on a back extension bench.',
    'Lower your chest with a flat back, then rise until your body is straight. Don\'t over-arch.',
  ]),
  m('neck-isometric', 'Neck holds', 'strength', 'neck', ['neck'], 'none', '5 sec each way x 3', [
    'Press your palm into your forehead while your neck gently pushes back. Nothing moves.',
    'Repeat on the back and both sides of your head. Easy pressure only.',
  ]),
  m('shrug', 'Dumbbell shrug', 'strength', 'neck', ['neck', 'upper-back'], 'dumbbells', '3 x 12', [
    'Hold weights at your sides.',
    'Lift your shoulders straight up toward your ears, pause, and lower slowly. No rolling.',
  ]),
  m('single-leg-calf-raise', 'Single-leg calf raise', 'strength', 'legs', ['calves'], 'none', '2 x 10 each side', [
    'Stand on one foot on a step, holding a wall.',
    'Lower your heel below the step, then rise all the way up.',
  ]),
  m('seated-calf-raise', 'Seated calf raise', 'strength', 'legs', ['calves'], 'dumbbells', '3 x 15', [
    'Sit with feet flat and a dumbbell resting on your knees.',
    'Lift your heels as high as you can, pause, and lower.',
  ]),
  m('behind-back-clasp', 'Behind-the-back chest opener', 'stretch', 'chest', ['chest', 'biceps', 'shoulders'], 'none', '1 min', [
    'Clasp your hands behind your back (hold a towel if they don\'t reach).',
    'Straighten your arms and lift your chest. Keep your chin level.',
  ]),
  m('wall-bicep-stretch', 'Wall bicep stretch', 'stretch', 'arms', ['biceps', 'chest'], 'none', '1 min each side', [
    'Put your palm flat on a wall behind you at shoulder height, thumb up.',
    'Slowly turn your body away from the wall until you feel the front of your arm.',
  ]),
  m('overhead-tricep-stretch', 'Overhead tricep stretch', 'stretch', 'arms', ['triceps', 'lats'], 'none', '1 min each side', [
    'Reach one arm overhead and bend the elbow so your hand drops behind your head.',
    'Use the other hand to ease the elbow back. Keep your ribs down.',
  ]),
  m('prayer-stretch', 'Prayer stretch', 'stretch', 'arms', ['forearms'], 'none', '1 min', [
    'Press your palms together in front of your chest.',
    'Lower your hands toward your waist, keeping palms together, until you feel your wrists.',
  ]),
  m('lat-stretch', 'Doorframe lat stretch', 'stretch', 'upper-back', ['lats', 'triceps'], 'none', '1 min each side', [
    'Hold a doorframe at head height with one hand.',
    'Sit your hips back and away until you feel it along the side of your back.',
  ]),
  m('sphinx', 'Sphinx', 'stretch', 'core', ['abs', 'lower-back'], 'none', '1 min', [
    'Lie face down and prop yourself up on your forearms.',
    'Let your belly relax toward the floor. Stay where your lower back feels okay.',
  ]),
  m('standing-side-bend', 'Standing side bend', 'stretch', 'core', ['obliques', 'lats'], 'none', '30 sec each side', [
    'Stand tall, reach one arm overhead.',
    'Lean gently to the other side without twisting.',
  ]),
  m('forward-fold', 'Standing forward fold', 'stretch', 'legs', ['hamstrings', 'lower-back'], 'none', '1 min', [
    'Feet hip-width, knees soft.',
    'Hinge forward and let your upper body hang. Bend your knees as much as you need.',
  ]),
  m('downward-dog', 'Downward dog', 'stretch', 'legs', ['calves', 'hamstrings', 'shoulders'], 'none', '1 min', [
    'From hands and knees, lift your hips up and back into an upside-down V.',
    'Pedal your heels toward the floor one at a time. Knees can stay bent.',
  ]),
];

const BY_ID = new Map(MOVES.map((mv) => [mv.id, mv]));
export function getMove(id: string): Move | undefined {
  return BY_ID.get(id);
}

// ---------- Routines ----------

export interface Step {
  moveId: string;
  dose: string;
}

export interface RoutineVersion {
  /** About how long it takes. */
  minutes: number;
  steps: Step[];
}

export interface Routine {
  id: string;
  name: string;
  /** One line under the name. */
  blurb: string;
  /** Mobility routines get suggested for stiffness; strength ones for areas not worked lately. */
  focus: 'mobility' | 'strength';
  /** Body Map zones this routine is mostly about. */
  zones: ZoneId[];
  /** Floor, middle, ceiling. */
  versions: [RoutineVersion, RoutineVersion, RoutineVersion];
}

const s = (moveId: string, dose: string): Step => ({ moveId, dose });

export const ROUTINES: Routine[] = [
  {
    id: 'hip-opener',
    name: 'Hip opener',
    blurb: 'Loosen up tight hips',
    focus: 'mobility',
    zones: ['hips', 'glutes'],
    versions: [
      { minutes: 10, steps: [s('hip-circles', '1 min'), s('figure-4', '1 min each side'), s('butterfly', '1 min'), s('childs-pose', '2 min'), s('glute-bridge', '2 x 10')] },
      { minutes: 20, steps: [s('ninety-ninety', '2 x 8'), s('hip-flexor-stretch', '1 min each side'), s('frog-stretch', '1 min'), s('glute-bridge', '3 x 12'), s('cossack-squat', '2 x 6 each side')] },
      { minutes: 30, steps: [s('ninety-ninety', '3 x 10'), s('couch-stretch', '1 min each side'), s('pigeon', '1 min each side'), s('cossack-squat', '3 x 8 each side'), s('hip-airplane', '2 x 5 each side')] },
    ],
  },
  {
    id: 'shoulder-reset',
    name: 'Shoulder reset',
    blurb: 'Free up stiff shoulders and upper back',
    focus: 'mobility',
    zones: ['shoulders', 'back'],
    versions: [
      { minutes: 10, steps: [s('arm-circles', '1 min'), s('wall-slides', '2 x 10'), s('doorway-stretch', '1 min'), s('thread-the-needle', '1 min each side'), s('side-reach', '1 min each side')] },
      { minutes: 20, steps: [s('band-pull-apart', '3 x 15'), s('wall-slides', '2 x 12'), s('cuban-press', '2 x 10, light'), s('thread-the-needle', '1 min each side'), s('cross-body-stretch', '1 min each side')] },
      { minutes: 30, steps: [s('face-pull', '3 x 12'), s('cuban-press', '3 x 10'), s('ytw', '2 x 6 each letter'), s('open-book', '2 x 8 each side'), s('sleeper-stretch', '1 min each side')] },
    ],
  },
  {
    id: 'strong-hips',
    name: 'Strong hips and glutes',
    blurb: 'Build strength around the hips',
    focus: 'strength',
    zones: ['hips', 'glutes', 'quads', 'hamstrings'],
    versions: [
      { minutes: 12, steps: [s('glute-bridge', '2 x 12'), s('clamshell', '2 x 12 each side'), s('side-leg-raise', '2 x 10 each side'), s('bird-dog', '2 x 8 each side'), s('figure-4', '1 min each side')] },
      { minutes: 22, steps: [s('single-leg-bridge', '3 x 8 each side'), s('band-walk', '3 x 10 steps each way'), s('reverse-lunge', '3 x 8 each side'), s('fire-hydrant', '2 x 10 each side'), s('hip-flexor-stretch', '1 min each side')] },
      { minutes: 35, steps: [s('hip-thrust', '3 x 10'), s('split-squat', '3 x 8 each side'), s('rdl', '3 x 10'), s('hip-abduction-machine', '3 x 12'), s('couch-stretch', '1 min each side')] },
    ],
  },
  {
    id: 'strong-shoulders',
    name: 'Strong shoulders and back',
    blurb: 'Build strength to protect the shoulders',
    focus: 'strength',
    zones: ['shoulders', 'back', 'chest', 'arms'],
    versions: [
      { minutes: 12, steps: [s('scap-push-up', '2 x 10'), s('ytw', '2 x 6 each letter'), s('incline-push-up', '2 x 8'), s('chin-tuck', '2 x 10'), s('doorway-stretch', '1 min')] },
      { minutes: 22, steps: [s('push-up', '3 x 8'), s('band-row', '3 x 12'), s('band-external-rotation', '2 x 12 each side'), s('lateral-raise', '2 x 12, light'), s('cross-body-stretch', '1 min each side')] },
      { minutes: 35, steps: [s('overhead-press', '3 x 8'), s('dumbbell-row', '3 x 10 each side'), s('lat-pulldown', '3 x 10'), s('face-pull', '3 x 12'), s('dumbbell-press', '3 x 10'), s('sleeper-stretch', '1 min each side')] },
    ],
  },
  {
    id: 'core-and-back',
    name: 'Core and low back',
    blurb: 'Steady core, happier lower back',
    focus: 'strength',
    zones: ['core', 'back'],
    versions: [
      { minutes: 10, steps: [s('cat-cow', '1 min'), s('dead-bug', '2 x 6 each side'), s('bird-dog', '2 x 6 each side'), s('knees-to-chest', '1 min'), s('supine-twist', '1 min each side')] },
      { minutes: 18, steps: [s('cat-cow', '1 min'), s('dead-bug', '2 x 8 each side'), s('side-plank', '2 x 20 sec each side'), s('bird-dog', '2 x 8 each side'), s('plank', '2 x 20 sec'), s('childs-pose', '1 min')] },
      { minutes: 25, steps: [s('dead-bug', '3 x 10 each side'), s('pallof-press', '3 x 10 each side'), s('side-plank', '3 x 30 sec each side'), s('plank', '3 x 30 sec'), s('supine-twist', '1 min each side')] },
    ],
  },
  {
    id: 'full-body-loosen-up',
    name: 'Full-body loosen-up',
    blurb: 'A little of everything, head to toe',
    focus: 'mobility',
    zones: ['neck', 'shoulders', 'back', 'hips', 'hamstrings', 'calves'],
    versions: [
      { minutes: 10, steps: [s('neck-side-stretch', '30 sec each side'), s('arm-circles', '1 min'), s('cat-cow', '1 min'), s('hip-circles', '1 min'), s('hamstring-stretch', '1 min each side'), s('childs-pose', '1 min')] },
      { minutes: 18, steps: [s('chin-tuck', '2 x 10'), s('wall-slides', '2 x 10'), s('open-book', '2 x 6 each side'), s('ninety-ninety', '2 x 6'), s('bodyweight-squat', '2 x 10'), s('calf-stretch', '1 min each side')] },
      { minutes: 25, steps: [s('thread-the-needle', '1 min each side'), s('band-pull-apart', '2 x 15'), s('lateral-lunge', '2 x 8 each side'), s('hip-flexor-stretch', '1 min each side'), s('rdl', '2 x 10'), s('quad-stretch', '1 min each side')] },
    ],
  },
];

export function getRoutine(id: string): Routine | undefined {
  return ROUTINES.find((r) => r.id === id);
}

export const LEVEL_LABELS: Record<DayLevel, string> = { 0: 'Floor', 1: 'Middle', 2: 'Ceiling' };
export const LEVEL_HINTS: Record<DayLevel, string> = {
  0: 'Home yoga, easy on the body',
  1: 'A short session at home',
  2: 'Gym day',
};

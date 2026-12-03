// Mannequin drawing. All shapes are fixed SVG markup built here (no user data),
// sized in a 200 x 400 viewBox.
import type { Build, View, ZoneId } from './types';

type Pt = [number, number];
const c = 100;
const BUILDS: Record<Build, { sh: number; wa: number; hp: number }> = {
  m: { sh: 36, wa: 26, hp: 28 },
  f: { sh: 31, wa: 22, hp: 32 },
};

const mx = (p: Pt): Pt => [2 * c - p[0], p[1]];
const P = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** Left half of a shape, mirrored back up the right side. */
function sym(start: Pt, segs: [Pt, Pt, Pt][]): string {
  let d = `M${P(start)}`;
  segs.forEach(s => (d += ` C${P(s[0])} ${P(s[1])} ${P(s[2])}`));
  for (let i = segs.length - 1; i >= 0; i--) {
    const prev = i ? segs[i - 1][2] : start;
    d += ` C${P(mx(segs[i][1]))} ${P(mx(segs[i][0]))} ${P(mx(prev))}`;
  }
  return d + 'Z';
}

/** Closed smooth path from a start point plus cubic segments, optionally mirrored. */
function loop(pts: Pt[], flip = false): string {
  const f = flip ? mx : (p: Pt) => p;
  let d = `M${P(f(pts[0]))}`;
  for (let i = 1; i < pts.length; i += 3) d += ` C${P(f(pts[i]))} ${P(f(pts[i + 1]))} ${P(f(pts[i + 2]))}`;
  return d + 'Z';
}

export type Clip = 't' | 'a' | 'l' | null; // torso, arms, legs

export interface Geometry {
  torso: string; arms: string; legs: string;
  base: string; head: string;
  zones: Record<ZoneId, { clip: Clip; svg: string }>;
  detail: Record<View, { on: string; dots: string; off: string }>;
}

export function geometry(build: Build): Geometry {
  const { sh, wa, hp } = BUILDS[build];
  const torso = sym([c - 9, 58], [
    [[c - 18, 60], [c - sh + 2, 64], [c - sh - 8, 72]],
    [[c - sh - 17, 77], [c - sh - 19, 90], [c - sh - 14, 100]],
    [[c - sh - 10, 105], [c - sh + 6, 100], [c - sh + 8, 106]],
    [[c - sh + 9, 122], [c - wa, 128], [c - wa, 140]],
    [[c - wa, 152], [c - hp, 160], [c - hp, 178]],
    [[c - hp, 192], [c - 14, 200], [c, 200]],
  ]);
  const arm: Pt[] = [[c-sh-8,92],[c-sh-16,92],[c-sh-18,110],[c-sh-18,130],[c-sh-18,150],[c-sh-20,165],[c-sh-19,185],[c-sh-18,200],[c-sh-16,210],[c-sh-15,212],
    [c-sh-12,213],[c-sh-9,213],[c-sh-7,212],[c-sh-6,200],[c-sh-5,185],[c-sh-5,165],[c-sh-5,145],[c-sh-3,120],[c-sh-2,104],[c-sh-2,96],[c-sh-4,92],[c-sh-8,92]];
  const leg: Pt[] = [[c-hp,176],[c-hp-2,200],[c-hp+1,240],[c-21,272],[c-22,282],[c-24,300],[c-22,318],[c-20,335],[c-16,350],[c-15,360],
    [c-12,361],[c-9,361],[c-6,360],[c-6,345],[c-5,325],[c-6,305],[c-7,292],[c-5,282],[c-5,272],[c-4,250],[c-2,220],[c-1,196],[c-1,188],[c-hp+4,178],[c-hp,176]];
  const arms = loop(arm) + loop(arm, true);
  const legs = loop(leg) + loop(leg, true);

  const both = (f: (s: number) => string) => f(-1) + f(1);
  const rr = (x: number, y: number, w: number, h: number, r: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const hand = (s: number) => `<ellipse cx="${c + s * (sh + 11)}" cy="221" rx="7" ry="12.5"/>`;
  const foot = (s: number) =>
    `<path d="M${c + s * 6} 356 C${c + s * 6} 368 ${c + s * 8} 374 ${c + s * 13} 374 C${c + s * 20} 374 ${c + s * 21} 368 ${c + s * 16} 356 Z"/>`;
  const head = `<ellipse cx="${c}" cy="25" rx="15.5" ry="19.5"/>`;

  return {
    torso, arms, legs, head,
    base: `<ellipse cx="${c - 15}" cy="28" rx="3" ry="5"/><ellipse cx="${c + 15}" cy="28" rx="3" ry="5"/>${head}${both(hand)}${both(foot)}<path d="${arms}"/><path d="${legs}"/><path d="${torso}"/>`,
    zones: {
      neck: { clip: null, svg: `<path d="M${c-7} 40 C${c-7} 50 ${c-9} 56 ${c-12} 62 Q${c} 66 ${c+12} 62 C${c+9} 56 ${c+7} 50 ${c+7} 40 Z"/>` },
      shoulders: { clip: 't', svg: both(s => `<ellipse cx="${c + s * (sh + 5)}" cy="86" rx="17" ry="20"/>`) },
      chest: { clip: 't', svg: `<path d="M${c-sh-4} 50 H${c+sh+4} V102 Q${c+sh*.5} 116 ${c} 106 Q${c-sh*.5} 116 ${c-sh-4} 102 Z"/>` },
      core: { clip: 't', svg: `<path d="M${c-sh} 102 Q${c-sh*.5} 116 ${c} 106 Q${c+sh*.5} 116 ${c+sh} 102 V154 Q${c} 166 ${c-sh} 154 Z"/>` },
      hips: { clip: 't', svg: `<path d="M${c-sh} 154 Q${c} 166 ${c+sh} 154 V210 H${c-sh} Z"/>` },
      back: { clip: 't', svg: `<path d="M${c-sh-4} 50 H${c+sh+4} V170 H${c-sh-4} Z"/>` },
      glutes: { clip: 't', svg: both(s => `<ellipse cx="${c + s * (hp / 2 + 1)}" cy="184" rx="${hp / 2 + 1}" ry="23"/>`) },
      arms: { clip: 'a', svg: both(s => rr(c + s * (sh + 11) - 14, 86, 28, 126, 12)) },
      quads: { clip: 'l', svg: both(s => rr(s < 0 ? c - hp - 6 : c + 1, 170, hp + 5, 102, 16)) },
      hamstrings: { clip: 'l', svg: both(s => rr(s < 0 ? c - hp - 6 : c + 1, 170, hp + 5, 102, 16)) },
      calves: { clip: 'l', svg: both(s => rr(s < 0 ? c - 30 : c + 1, 283, 29, 77, 13)) },
    },
    detail: {
      front: {
        on: `M${c-5} 63 Q${c-sh*.55} 59 ${c-sh+3} 68 M${c+5} 63 Q${c+sh*.55} 59 ${c+sh-3} 68 M${c} 72 V102 M${c} 114 V146 ` +
          `M${c-wa+5} 124 Q${c} 128 ${c+wa-5} 124 M${c-wa+6} 137 Q${c} 141 ${c+wa-6} 137 ` +
          `M${c-wa+1} 150 Q${c-11} 170 ${c-4} 190 M${c+wa-1} 150 Q${c+11} 170 ${c+4} 190` +
          both(s => ` M${c+s*(sh+11)} 146 q${s*-3} 4 0 8 M${c+s*(hp/2+2)} 206 Q${c+s*(hp/2-2)} 236 ${c+s*(hp/2+4)} 262 M${c+s*13} 292 Q${c+s*16} 322 ${c+s*12} 350`),
        dots: `<circle cx="${c}" cy="150" r="1.4"/>`,
        off: both(s => `M${c + s * 13} 273 a4 5 0 1 0 0.1 0`),
      },
      back: {
        on: `M${c} 60 V164` + both(s => ` M${c+s*7} 78 Q${c+s*(sh-4)} 76 ${c+s*(sh-6)} 98 Q${c+s*(sh-10)} 112 ${c+s*8} 104 M${c+s*6} 138 Q${c+s*(wa-4)} 140 ${c+s*(wa-2)} 152 M${c+s*(hp/2+2)} 204 V264 M${c+s*15} 290 Q${c+s*24} 312 ${c+s*15} 332 Q${c+s*8} 312 ${c+s*15} 290 M${c+s*(sh+11)} 148 q${s*3} 4 0 8`),
        dots: '',
        off: both(s => `M${c + s * 7} 276 Q${c + s * 13} 280 ${c + s * 19} 276`),
      },
    },
  };
}

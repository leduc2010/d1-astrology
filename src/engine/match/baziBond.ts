import {
  type Branch,
  branchMinus,
  controlledBy,
  controls,
  type Element,
  type StemBranch,
  stemElement,
} from '../ganzhi/ganzhi';
import { stemBondOf, type StemBond } from './folk';

/**
 * A fuller Four Pillars match than the Kotlin port in baziMatch.ts. RN-only.
 *
 * The day pillar weighs most: the day stems are the two people, the day branches their spouse
 * palaces. Clashes, harms and punishments are looked for between every pair of pillars; each
 * person's spouse star and useful element are checked against the other chart; and the luck
 * pillars running now are compared.
 */

/** Every classical link two branches can have; one pair may have several (e.g. harm and punishment). */
export enum BranchLink {
  SIX_HARMONY,
  TRINE,
  CLASH,
  HARM,
  PUNISHMENT,
  DESTRUCTION,
}

const PUNISHMENT_GROUPS: readonly (readonly Branch[])[] = [
  [2, 5, 8], // Dần, Tỵ, Thân: punishment without gratitude
  [1, 10, 7], // Sửu, Tuất, Mùi: punishment of arrogance
  [0, 3], // Tý, Mão: punishment of rudeness
];
const SELF_PUNISHING: readonly Branch[] = [4, 6, 9, 11]; // Thìn, Ngọ, Dậu, Hợi
const DESTRUCTION_PAIRS: readonly (readonly [Branch, Branch])[] = [
  [0, 9],
  [6, 3],
  [8, 5],
  [2, 11],
  [4, 1],
  [10, 7],
];

export function branchLinks(a: Branch, b: Branch): readonly BranchLink[] {
  const out: BranchLink[] = [];
  const gap = branchMinus(a, b);
  if ((a + b) % 12 === 1) out.push(BranchLink.SIX_HARMONY);
  if (gap === 4 || gap === 8) out.push(BranchLink.TRINE);
  if (gap === 6) out.push(BranchLink.CLASH);
  if ((a + b) % 12 === 7) out.push(BranchLink.HARM);
  const punishes =
    (a === b && SELF_PUNISHING.includes(a)) ||
    PUNISHMENT_GROUPS.some((g) => a !== b && g.includes(a) && g.includes(b));
  if (punishes) out.push(BranchLink.PUNISHMENT);
  if (DESTRUCTION_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) out.push(BranchLink.DESTRUCTION);
  return out;
}

export const isHarmoniousLink = (l: BranchLink): boolean => l === BranchLink.SIX_HARMONY || l === BranchLink.TRINE;

export enum PillarSlot {
  YEAR,
  MONTH,
  DAY,
  HOUR,
}

/** One person's side of a Four Pillars match. */
export interface BaziMatchSide {
  readonly year: StemBranch;
  readonly month: StemBranch;
  readonly day: StemBranch;
  /** Null without a birth time. */
  readonly hour: StemBranch | null;
  readonly male: boolean;
  /** The element that best balances this chart. */
  readonly useful: Element;
  /** Count of each element over the known pillars. */
  readonly balance: ReadonlyMap<Element, number>;
  /** The ten-year luck pillar running now, if any. */
  readonly luck: StemBranch | null;
}

export interface CrossLink {
  readonly first: PillarSlot;
  readonly second: PillarSlot;
  readonly links: readonly BranchLink[];
}

export interface BaziBond {
  /** The two day masters: combine, feed, match or control. */
  readonly dayMasters: StemBond;
  /** Links between the two spouse palaces (day branches). */
  readonly spousePalaces: readonly BranchLink[];
  /** Notable links between the other pillars (day–day left out). */
  readonly crossLinks: readonly CrossLink[];
  /** Each person's day master is the other's spouse star (men: the element they control; women: the element controlling them). */
  readonly firstIsSecondsSpouseStar: boolean;
  readonly secondIsFirstsSpouseStar: boolean;
  /** One chart is rich (three or more of its eight characters) in the other's useful element. */
  readonly firstFeedsSecond: boolean;
  readonly secondFeedsFirst: boolean;
  /** Links between the two luck pillars running now; null when either has none. */
  readonly luck: readonly BranchLink[] | null;
}

const pillarsOf = (s: BaziMatchSide): readonly [PillarSlot, StemBranch][] =>
  [
    [PillarSlot.YEAR, s.year],
    [PillarSlot.MONTH, s.month],
    [PillarSlot.DAY, s.day],
    ...(s.hour ? [[PillarSlot.HOUR, s.hour] as [PillarSlot, StemBranch]] : []),
  ] as [PillarSlot, StemBranch][];

/** The element a person's spouse star carries. */
export function spouseStarElement(side: BaziMatchSide): Element {
  const dm = stemElement(side.day.stem);
  return side.male ? controls(dm) : controlledBy(dm);
}

const RICH = 3;

export function baziBond(a: BaziMatchSide, b: BaziMatchSide): BaziBond {
  const crossLinks: CrossLink[] = [];
  for (const [sa, pa] of pillarsOf(a)) {
    for (const [sb, pb] of pillarsOf(b)) {
      if (sa === PillarSlot.DAY && sb === PillarSlot.DAY) continue;
      const links = branchLinks(pa.branch, pb.branch).filter((l) => l !== BranchLink.DESTRUCTION);
      if (links.length > 0) crossLinks.push(Object.freeze({ first: sa, second: sb, links }));
    }
  }
  return Object.freeze({
    dayMasters: stemBondOf(a.day.stem, b.day.stem),
    spousePalaces: branchLinks(a.day.branch, b.day.branch),
    crossLinks: Object.freeze(crossLinks),
    firstIsSecondsSpouseStar: stemElement(a.day.stem) === spouseStarElement(b),
    secondIsFirstsSpouseStar: stemElement(b.day.stem) === spouseStarElement(a),
    firstFeedsSecond: (a.balance.get(b.useful) ?? 0) >= RICH,
    secondFeedsFirst: (b.balance.get(a.useful) ?? 0) >= RICH,
    luck: a.luck && b.luck ? branchLinks(a.luck.branch, b.luck.branch) : null,
  });
}

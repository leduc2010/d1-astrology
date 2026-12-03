import { Planet } from '../astro/planets';
import type { Element } from '../ganzhi/ganzhi';
import type { MainStar } from '../ziwei/ziwei';
import { Koota, ManglikMatch, MatchDosha, type AshtakootResult } from './ashtakoot';
import { BranchLink, type BaziBond } from './baziBond';
import { BranchBond, ElementBond, HouseMansion, isSupportiveBond, type NaYinBond, type StemBond } from './folk';
import { crossAspectStrength, RELATIONSHIP_HOUSES, type HouseOverlay } from './synastryPlus';
import { isHarmonious, type CrossAspect } from './synastry';
import type { ZiWeiBond } from './ziweiBond';

/**
 * Five systems read one relationship; their findings are gathered into five plain dimensions.
 * RN-only. Every finding is a [Signal] (a value from about −2 to +2 and the reason behind it), so
 * the page can say why. No overall score is formed (project content rule): each dimension gets a
 * level and the number of systems that agree.
 */

export enum MatchSystem {
  WESTERN,
  BAZI,
  ZIWEI,
  VEDIC,
  FOLK,
}

export const MATCH_SYSTEMS: readonly MatchSystem[] = [
  MatchSystem.WESTERN,
  MatchSystem.BAZI,
  MatchSystem.ZIWEI,
  MatchSystem.VEDIC,
  MatchSystem.FOLK,
];

export enum Dimension {
  /** Feelings and being understood. */
  EMOTION,
  COMMUNICATION,
  /** Attraction and intimacy (for friends and colleagues: shared drive). */
  PASSION,
  /** Staying together. */
  COMMITMENT,
  /** Growing together over the years. */
  GROWTH,
}

export const DIMENSIONS: readonly Dimension[] = [
  Dimension.EMOTION,
  Dimension.COMMUNICATION,
  Dimension.PASSION,
  Dimension.COMMITMENT,
  Dimension.GROWTH,
];

/** Why a signal is there; the page turns each into words. */
export type SignalReason =
  | { readonly kind: 'aspect'; readonly aspect: CrossAspect }
  | { readonly kind: 'overlay'; readonly overlay: HouseOverlay; readonly firstInSecond: boolean }
  | { readonly kind: 'dayMasters'; readonly bond: StemBond }
  | { readonly kind: 'spousePalaces'; readonly links: readonly BranchLink[] }
  | { readonly kind: 'crossPillars'; readonly harmonies: number; readonly tensions: number }
  | { readonly kind: 'spouseStar'; readonly firstIsSecondsStar: boolean }
  | { readonly kind: 'feeds'; readonly firstFeedsSecond: boolean }
  | { readonly kind: 'luck'; readonly links: readonly BranchLink[] }
  | { readonly kind: 'truyenTinh'; readonly stars: readonly MainStar[]; readonly firstSpouseInSecondLife: boolean }
  | { readonly kind: 'sharedLife'; readonly stars: readonly MainStar[] }
  | { readonly kind: 'lifeElements'; readonly bond: ElementBond }
  | { readonly kind: 'bureaus'; readonly bond: ElementBond }
  | { readonly kind: 'koota'; readonly koota: Koota; readonly points: number; readonly max: number }
  | { readonly kind: 'dosha'; readonly dosha: MatchDosha; readonly cancelled: boolean }
  | { readonly kind: 'manglik'; readonly match: ManglikMatch }
  | { readonly kind: 'naYin'; readonly bond: NaYinBond }
  | { readonly kind: 'yearStems'; readonly bond: StemBond }
  | { readonly kind: 'yearBranches'; readonly bond: BranchBond }
  | { readonly kind: 'mansion'; readonly mansion: HouseMansion }
  | { readonly kind: 'weddingYears'; readonly clearYears: number; readonly of: number };

export interface Signal {
  readonly system: MatchSystem;
  readonly dimension: Dimension;
  /** Roughly −2 (strong tension) … +2 (strong support). */
  readonly value: number;
  readonly reason: SignalReason;
}

export interface MatchInputs {
  /** Cross aspects, [first] from the first person's chart. */
  readonly aspects: readonly CrossAspect[];
  /** The first's planets in the second's houses, and the reverse (empty without birth times). */
  readonly overlaysFirstInSecond: readonly HouseOverlay[];
  readonly overlaysSecondInFirst: readonly HouseOverlay[];
  readonly bazi: BaziBond;
  /** Null unless both birth times are known. */
  readonly ziwei: ZiWeiBond | null;
  readonly ashtakoot: AshtakootResult;
  readonly manglik: ManglikMatch;
  readonly folk: {
    readonly yearStems: StemBond;
    readonly yearBranches: BranchBond;
    readonly naYin: NaYinBond;
    readonly mansion: HouseMansion;
  };
  /** Of the next few years, how many are clear for a wedding; null for non-romantic bonds. */
  readonly weddingYears: { readonly clear: number; readonly of: number } | null;
  /** Partners and spouses: marriage-only signals (spouse stars, wedding years) count. */
  readonly romantic: boolean;
}

export enum DimensionLevel {
  VERY_GOOD,
  GOOD,
  NURTURE,
  CHALLENGING,
}

export interface DimensionReading {
  readonly dimension: Dimension;
  readonly level: DimensionLevel;
  /** Mean of the systems' net values, −2…+2 (drives the radar only; never shown as a number). */
  readonly score: number;
  /** Systems leaning positive / systems with something to say. */
  readonly agreeing: number;
  readonly available: number;
  readonly signals: readonly Signal[];
}

export interface MatchDimensions {
  readonly dimensions: readonly DimensionReading[];
  /** The clearest supports and the clearest tensions, at most three each, systems mixed. */
  readonly strengths: readonly Signal[];
  readonly cares: readonly Signal[];
}

const S = MatchSystem;
const D = Dimension;
const clamp = (x: number, lo = -2, hi = 2) => Math.min(hi, Math.max(lo, x));

/** Western: each cross aspect feeds the dimension its planets speak to. */
function westernSignals(i: MatchInputs): Signal[] {
  const out: Signal[] = [];
  const has = (a: CrossAspect, x: Planet, ys: readonly Planet[]) =>
    (a.first === x && ys.includes(a.second)) || (a.second === x && ys.includes(a.first));
  for (const a of i.aspects) {
    const s = crossAspectStrength(a);
    if (s < 0.15) continue;
    const harmonious = isHarmonious(a);
    const dims: Dimension[] = [];
    if (has(a, Planet.MOON, [Planet.MOON, Planet.SUN, Planet.VENUS]) || has(a, Planet.VENUS, [Planet.SUN])) dims.push(D.EMOTION);
    if (has(a, Planet.MERCURY, [Planet.MERCURY, Planet.SUN, Planet.MOON])) dims.push(D.COMMUNICATION);
    if (has(a, Planet.MARS, [Planet.VENUS, Planet.MARS, Planet.SUN]) || has(a, Planet.VENUS, [Planet.VENUS])) dims.push(D.PASSION);
    if (has(a, Planet.SATURN, [Planet.SUN, Planet.MOON, Planet.VENUS])) dims.push(D.COMMITMENT);
    if (has(a, Planet.JUPITER, [Planet.SUN, Planet.MOON, Planet.VENUS, Planet.JUPITER])) dims.push(D.GROWTH);
    for (const dimension of dims) {
      // Saturn and Jupiter in tension still bind; they weigh less against.
      const soft = dimension === D.COMMITMENT || dimension === D.GROWTH ? 0.5 : 0.8;
      out.push({ system: S.WESTERN, dimension, value: harmonious ? s * 1.5 : -s * 1.5 * soft, reason: { kind: 'aspect', aspect: a } });
    }
  }
  const overlays = (list: readonly HouseOverlay[], firstInSecond: boolean) => {
    for (const o of list) {
      if (!RELATIONSHIP_HOUSES.includes(o.house)) continue;
      const personal = o.planet === Planet.VENUS || o.planet === Planet.MARS || o.planet === Planet.SUN || o.planet === Planet.MOON;
      if (!personal) continue;
      const dimension = o.house === 7 ? D.COMMITMENT : D.PASSION;
      out.push({ system: S.WESTERN, dimension, value: 0.6, reason: { kind: 'overlay', overlay: o, firstInSecond } });
    }
  };
  overlays(i.overlaysFirstInSecond, true);
  overlays(i.overlaysSecondInFirst, false);
  return out;
}

const elementValue = (bond: ElementBond, weight: number): number =>
  bond === ElementBond.SAME ? weight * 0.4 : isSupportiveBond(bond) ? weight : -weight;

function linkValue(links: readonly BranchLink[], weight: number): number {
  let v = 0;
  for (const l of links) {
    if (l === BranchLink.SIX_HARMONY || l === BranchLink.TRINE) v += weight;
    else if (l === BranchLink.CLASH) v -= weight;
    else if (l === BranchLink.HARM || l === BranchLink.PUNISHMENT) v -= weight * 0.7;
    else if (l === BranchLink.DESTRUCTION) v -= weight * 0.3;
  }
  return clamp(v);
}

function baziSignals(i: MatchInputs): Signal[] {
  const b = i.bazi;
  const out: Signal[] = [];
  const dm = b.dayMasters;
  out.push({
    system: S.BAZI,
    dimension: D.COMMUNICATION,
    value: dm.combines ? 1.2 : elementValue(dm.elements, 0.6),
    reason: { kind: 'dayMasters', bond: dm },
  });
  if (b.spousePalaces.length > 0) {
    out.push({ system: S.BAZI, dimension: D.COMMITMENT, value: linkValue(b.spousePalaces, 1.5), reason: { kind: 'spousePalaces', links: b.spousePalaces } });
  }
  let harmonies = 0;
  let tensions = 0;
  for (const c of b.crossLinks) {
    for (const l of c.links) {
      if (l === BranchLink.SIX_HARMONY || l === BranchLink.TRINE) harmonies++;
      else tensions++;
    }
  }
  if (harmonies + tensions > 0) {
    out.push({
      system: S.BAZI,
      dimension: D.EMOTION,
      value: clamp(0.3 * harmonies - 0.3 * tensions, -1, 1),
      reason: { kind: 'crossPillars', harmonies, tensions },
    });
  }
  if (b.firstFeedsSecond) out.push({ system: S.BAZI, dimension: D.EMOTION, value: 0.8, reason: { kind: 'feeds', firstFeedsSecond: true } });
  if (b.secondFeedsFirst) out.push({ system: S.BAZI, dimension: D.EMOTION, value: 0.8, reason: { kind: 'feeds', firstFeedsSecond: false } });
  if (i.romantic) {
    if (b.firstIsSecondsSpouseStar) out.push({ system: S.BAZI, dimension: D.PASSION, value: 1, reason: { kind: 'spouseStar', firstIsSecondsStar: true } });
    if (b.secondIsFirstsSpouseStar) out.push({ system: S.BAZI, dimension: D.PASSION, value: 1, reason: { kind: 'spouseStar', firstIsSecondsStar: false } });
  }
  if (b.luck && b.luck.length > 0) {
    out.push({ system: S.BAZI, dimension: D.GROWTH, value: linkValue(b.luck, 1), reason: { kind: 'luck', links: b.luck } });
  }
  return out;
}

function ziweiSignals(i: MatchInputs): Signal[] {
  const z = i.ziwei;
  if (!z) return [];
  const out: Signal[] = [];
  const tt = (stars: readonly MainStar[], firstSpouseInSecondLife: boolean) => {
    if (stars.length === 0) return;
    const reason: SignalReason = { kind: 'truyenTinh', stars, firstSpouseInSecondLife };
    out.push({ system: S.ZIWEI, dimension: D.PASSION, value: 1.2, reason });
    out.push({ system: S.ZIWEI, dimension: D.COMMITMENT, value: 0.6, reason });
  };
  tt(z.firstSpouseInSecondLife, true);
  tt(z.secondSpouseInFirstLife, false);
  if (z.sharedLifeStars.length > 0) {
    out.push({ system: S.ZIWEI, dimension: D.COMMUNICATION, value: 0.6, reason: { kind: 'sharedLife', stars: z.sharedLifeStars } });
  }
  out.push({ system: S.ZIWEI, dimension: D.EMOTION, value: elementValue(z.lifeElements, 0.7), reason: { kind: 'lifeElements', bond: z.lifeElements } });
  out.push({ system: S.ZIWEI, dimension: D.GROWTH, value: elementValue(z.bureaus, 0.6), reason: { kind: 'bureaus', bond: z.bureaus } });
  return out;
}

function vedicSignals(i: MatchInputs): Signal[] {
  const out: Signal[] = [];
  const k = (koota: Koota) => i.ashtakoot.kootas.find((x) => x.koota === koota)!;
  const push = (dimension: Dimension, koota: Koota, value: number) => {
    const s = k(koota);
    out.push({ system: S.VEDIC, dimension, value, reason: { kind: 'koota', koota, points: s.points, max: s.max } });
  };
  const frac = (koota: Koota) => k(koota).points / k(koota).max;
  // Kootas scaled to −1…+1 around their midpoint, weighted by how much they tell.
  const centred = (koota: Koota, weight: number) => (frac(koota) * 2 - 1) * weight;
  push(D.EMOTION, Koota.GANA, centred(Koota.GANA, 1));
  push(D.COMMUNICATION, Koota.GRAHA_MAITRI, centred(Koota.GRAHA_MAITRI, 1));
  push(D.COMMUNICATION, Koota.VARNA, centred(Koota.VARNA, 0.2));
  push(D.PASSION, Koota.YONI, centred(Koota.YONI, 1));
  push(D.PASSION, Koota.VASHYA, centred(Koota.VASHYA, 0.4));
  push(D.GROWTH, Koota.TARA, centred(Koota.TARA, 0.8));
  const nadiDosha = i.ashtakoot.doshas.find((d) => d.dosha === MatchDosha.NADI);
  const bhakootDosha = i.ashtakoot.doshas.find((d) => d.dosha === MatchDosha.BHAKOOT);
  push(D.COMMITMENT, Koota.NADI, nadiDosha ? (nadiDosha.cancelled ? -0.3 : -1.5) : 1);
  push(D.EMOTION, Koota.BHAKOOT, bhakootDosha ? (bhakootDosha.cancelled ? -0.2 : -0.8) : 0.8);
  // A Gana dosha is the Gana koota at 0–1, already scored above; it is not counted again.
  if (i.romantic) {
    out.push({
      system: S.VEDIC,
      dimension: D.COMMITMENT,
      value: i.manglik === ManglikMatch.ONE ? -0.8 : 0.3,
      reason: { kind: 'manglik', match: i.manglik },
    });
  }
  return out;
}

const MANSION_VALUE: Readonly<Record<HouseMansion, number>> = {
  [HouseMansion.SHENG_QI]: 1.2,
  [HouseMansion.YAN_NIAN]: 1.2,
  [HouseMansion.TIAN_YI]: 0.9,
  [HouseMansion.FU_WEI]: 0.6,
  [HouseMansion.HUO_HAI]: -0.7,
  [HouseMansion.LIU_SHA]: -0.8,
  [HouseMansion.WU_GUI]: -1,
  [HouseMansion.JUE_MING]: -1.5,
};

const folkSignals = (i: MatchInputs): Signal[] => folkMatchSignals(i.folk, i.romantic ? i.weddingYears : null);

/**
 * The folk age match alone: year stems, year branches, nạp âm and cung phi, plus the wedding years
 * when given (romantic bonds only). Also used by the quick match, which knows only the birth years.
 */
export function folkMatchSignals(
  f: MatchInputs['folk'],
  weddingYears: { readonly clear: number; readonly of: number } | null,
): Signal[] {
  const out: Signal[] = [];
  out.push({
    system: S.FOLK,
    dimension: D.EMOTION,
    value: f.naYin.sameSound ? 0.8 : elementValue(f.naYin.elements, 0.8),
    reason: { kind: 'naYin', bond: f.naYin },
  });
  out.push({
    system: S.FOLK,
    dimension: D.COMMUNICATION,
    value: f.yearStems.combines ? 1 : elementValue(f.yearStems.elements, 0.4),
    reason: { kind: 'yearStems', bond: f.yearStems },
  });
  const branchValue: Readonly<Record<BranchBond, number>> = {
    [BranchBond.TRINE]: 1,
    [BranchBond.HARMONY]: 1,
    [BranchBond.NEUTRAL]: 0,
    [BranchBond.CLASH]: -1,
    [BranchBond.HARM]: -0.7,
  };
  out.push({ system: S.FOLK, dimension: D.PASSION, value: branchValue[f.yearBranches], reason: { kind: 'yearBranches', bond: f.yearBranches } });
  out.push({ system: S.FOLK, dimension: D.COMMITMENT, value: MANSION_VALUE[f.mansion], reason: { kind: 'mansion', mansion: f.mansion } });
  if (weddingYears) {
    const { clear, of } = weddingYears;
    out.push({ system: S.FOLK, dimension: D.GROWTH, value: clear > 0 ? 0.4 : -0.3, reason: { kind: 'weddingYears', clearYears: clear, of } });
  }
  return out;
}

/** Every signal of the five systems. */
export function matchSignals(i: MatchInputs): readonly Signal[] {
  return [...westernSignals(i), ...baziSignals(i), ...ziweiSignals(i), ...vedicSignals(i), ...folkSignals(i)];
}

/** A system leans one way on a dimension when its net value passes this. */
const LEAN = 0.3;

export function levelOf(score: number): DimensionLevel {
  if (score >= 0.8) return DimensionLevel.VERY_GOOD;
  if (score >= 0.2) return DimensionLevel.GOOD;
  if (score > -0.4) return DimensionLevel.NURTURE;
  return DimensionLevel.CHALLENGING;
}

/**
 * Whether a system's net backs the dimension's level: positive levels count the systems leaning
 * positive, "challenging" those leaning negative, "nurture" those not clearly positive.
 */
function leansWith(level: DimensionLevel, net: number): boolean {
  switch (level) {
    case DimensionLevel.VERY_GOOD:
    case DimensionLevel.GOOD:
      return net >= LEAN;
    case DimensionLevel.NURTURE:
      return net < LEAN;
    case DimensionLevel.CHALLENGING:
      return net <= -LEAN;
  }
}

const MAX_POINTS = 3;

/** Picks up to three signals, one per system first, then the next strongest. */
function pick(signals: readonly Signal[]): Signal[] {
  // One finding can feed two dimensions (truyền tinh); list it once.
  const unique = signals.filter((s, i) => signals.findIndex((o) => o.reason === s.reason) === i);
  const out: Signal[] = [];
  const seen = new Set<MatchSystem>();
  for (const s of unique) {
    if (out.length < MAX_POINTS && !seen.has(s.system)) {
      out.push(s);
      seen.add(s.system);
    }
  }
  for (const s of unique) if (out.length < MAX_POINTS && !out.includes(s)) out.push(s);
  return out;
}

export function matchDimensions(i: MatchInputs): MatchDimensions {
  const signals = matchSignals(i);
  const dimensions = DIMENSIONS.map((dimension): DimensionReading => {
    const mine = signals.filter((s) => s.dimension === dimension);
    const nets = MATCH_SYSTEMS.flatMap((system) => {
      const own = mine.filter((s) => s.system === system);
      return own.length === 0 ? [] : [clamp(own.reduce((sum, s) => sum + s.value, 0))];
    });
    const score = nets.length === 0 ? 0 : nets.reduce((a, b) => a + b, 0) / nets.length;
    return Object.freeze({
      dimension,
      level: levelOf(score),
      score,
      agreeing: nets.filter((n) => leansWith(levelOf(score), n)).length,
      available: nets.length,
      signals: Object.freeze([...mine].sort((a, b) => Math.abs(b.value) - Math.abs(a.value))),
    });
  });
  const byStrength = [...signals].sort((a, b) => b.value - a.value);
  return Object.freeze({
    dimensions: Object.freeze(dimensions),
    strengths: Object.freeze(pick(byStrength.filter((s) => s.value >= 0.5))),
    cares: Object.freeze(pick([...byStrength].reverse().filter((s) => s.value <= -0.5))),
  });
}

/** The pair of day-master elements the couple label is drawn from, in a stable order. */
export const coupleElements = (first: Element, second: Element): readonly [Element, Element] =>
  first <= second ? [first, second] : [second, first];

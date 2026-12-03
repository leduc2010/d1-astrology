import { mod } from '../util';
import { Graha, naturalRelation, rashiLord, Relation } from '../vedic/graha';
import { Gana, NAKSHATRA_INFO, nakshatraOf, Yoni } from '../vedic/nakshatra';

/**
 * Ashtakoot (Guna Milan), the eight-fold Vedic match of two Moons. RN-only. Inputs are the sidereal
 * Moon longitudes; the classical tables read one person as the groom and the other as the bride
 * (Varna, Gana and the Tara/Bhakoot counts). For two people of the same gender the first is read
 * as the groom.
 */
export enum Koota {
  VARNA,
  VASHYA,
  TARA,
  YONI,
  GRAHA_MAITRI,
  GANA,
  BHAKOOT,
  NADI,
}

export const KOOTAS: readonly Koota[] = [
  Koota.VARNA,
  Koota.VASHYA,
  Koota.TARA,
  Koota.YONI,
  Koota.GRAHA_MAITRI,
  Koota.GANA,
  Koota.BHAKOOT,
  Koota.NADI,
];

export const KOOTA_MAX: Readonly<Record<Koota, number>> = {
  [Koota.VARNA]: 1,
  [Koota.VASHYA]: 2,
  [Koota.TARA]: 3,
  [Koota.YONI]: 4,
  [Koota.GRAHA_MAITRI]: 5,
  [Koota.GANA]: 6,
  [Koota.BHAKOOT]: 7,
  [Koota.NADI]: 8,
};

export const ASHTAKOOT_MAX = 36;

export interface KootaScore {
  readonly koota: Koota;
  readonly points: number;
  readonly max: number;
}

export enum MatchDosha {
  NADI,
  BHAKOOT,
  GANA,
}

export interface DoshaMark {
  readonly dosha: MatchDosha;
  /** Cancelled by the classical exceptions (see each rule). */
  readonly cancelled: boolean;
}

export interface AshtakootResult {
  readonly kootas: readonly KootaScore[];
  /** Sum of the kootas (0–36). Used inside the app's weighting; not shown as a headline score. */
  readonly total: number;
  readonly doshas: readonly DoshaMark[];
}

/** Moon sign (0 = Aries) and nakshatra (0 = Ashwini) of a sidereal longitude. */
const moonOf = (lon: number) => {
  const l = mod(lon, 360);
  return { sign: Math.floor(l / 30), nakshatra: nakshatraOf(l).nakshatra, degree: l - Math.floor(l / 30) * 30 };
};

/** Varna rank by Moon sign: water 4 (Brahmin), fire 3 (Kshatriya), earth 2 (Vaishya), air 1 (Shudra). */
const VARNA_RANK = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4];

/** Vashya groups of the Ashtakoot (not the South Indian sign list): quadruped, human, water, wild (Leo), insect (Scorpio). */
enum VashyaGroup {
  QUADRUPED,
  HUMAN,
  WATER,
  WILD,
  INSECT,
}

/** Sagittarius is human in its first half and quadruped after; Capricorn quadruped, then water. */
function vashyaGroup(sign: number, degree: number): VashyaGroup {
  const half = degree < 15;
  switch (sign) {
    case 0:
    case 1:
      return VashyaGroup.QUADRUPED;
    case 3:
    case 11:
      return VashyaGroup.WATER;
    case 4:
      return VashyaGroup.WILD;
    case 7:
      return VashyaGroup.INSECT;
    case 8:
      return half ? VashyaGroup.HUMAN : VashyaGroup.QUADRUPED;
    case 9:
      return half ? VashyaGroup.QUADRUPED : VashyaGroup.WATER;
    default:
      return VashyaGroup.HUMAN; // Gemini, Virgo, Libra, Aquarius
  }
}

/**
 * Vashya points, bride group (rows) × groom group (columns), as the Saravali / Maitreya tables and
 * PyJHora give them (P13.6 cross-check). Half points where the groups only partly hold each other.
 */
const VASHYA_TABLE: readonly (readonly number[])[] = [
  [2, 0, 0, 0.5, 0],
  [1, 2, 1, 0.5, 1],
  [0.5, 1, 2, 1, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2],
];

const Y = Yoni;
const YONI_ORDER: readonly Yoni[] = [
  Y.HORSE, Y.ELEPHANT, Y.SHEEP, Y.SERPENT, Y.DOG, Y.CAT, Y.RAT, Y.COW, Y.BUFFALO, Y.TIGER, Y.DEER, Y.MONKEY, Y.MONGOOSE, Y.LION,
];
/** The classical yoni table: 4 same, 3 friendly, 2 neutral, 1 unfriendly, 0 sworn enemies. */
const YONI_TABLE: readonly (readonly number[])[] = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

/**
 * Groom (rows) × bride (columns) gana points, as the Saravali / Maitreya tables, PyJHora and
 * FindYourFate give them (P13.6 cross-check): a Deva bride with a Manushya groom is the classic
 * match (6), the reverse 5; a Rakshasa groom with a Deva bride 0, the reverse 1.
 */
const GANA_TABLE: Readonly<Record<Gana, Readonly<Record<Gana, number>>>> = {
  [Gana.DEVA]: { [Gana.DEVA]: 6, [Gana.MANUSHYA]: 5, [Gana.RAKSHASA]: 1 },
  [Gana.MANUSHYA]: { [Gana.DEVA]: 6, [Gana.MANUSHYA]: 6, [Gana.RAKSHASA]: 0 },
  [Gana.RAKSHASA]: { [Gana.DEVA]: 0, [Gana.MANUSHYA]: 0, [Gana.RAKSHASA]: 6 },
};

/** Nadi of each nakshatra: 0 Aadi, 1 Madhya, 2 Antya (the zigzag from Ashwini). */
export const nadiOf = (nakshatra: number): number => [0, 1, 2, 2, 1, 0][nakshatra % 6]!;

/** Inclusive count from nakshatra (or sign) [from] to [to] in a cycle of [size]. */
const countFrom = (from: number, to: number, size: number): number => mod(to - from, size) + 1;

/** Tara: counts from each Moon nakshatra to the other; remainders 3, 5 and 7 (mod 9) are unfavourable. */
function taraPoints(groom: number, bride: number): number {
  const good = (from: number, to: number) => ![3, 5, 7].includes(countFrom(from, to, 27) % 9);
  return (good(bride, groom) ? 1.5 : 0) + (good(groom, bride) ? 1.5 : 0);
}

function maitriPoints(a: Graha, b: Graha): number {
  if (a === b) return 5;
  const ab = naturalRelation(a, b);
  const ba = naturalRelation(b, a);
  const friends = [ab, ba].filter((r) => r === Relation.FRIEND).length;
  const enemies = [ab, ba].filter((r) => r === Relation.ENEMY).length;
  if (friends === 2) return 5;
  if (friends === 1 && enemies === 0) return 4;
  if (friends === 0 && enemies === 0) return 3;
  if (friends === 1 && enemies === 1) return 1;
  if (enemies === 1) return 0.5;
  return 0;
}

/** Ashtakoot of a groom's and a bride's sidereal Moon longitudes. */
export function ashtakoot(groomMoon: number, brideMoon: number): AshtakootResult {
  const g = moonOf(groomMoon);
  const b = moonOf(brideMoon);
  const gInfo = NAKSHATRA_INFO[g.nakshatra]!;
  const bInfo = NAKSHATRA_INFO[b.nakshatra]!;
  const gLord = rashiLord(g.sign);
  const bLord = rashiLord(b.sign);
  const lordsFriendly = gLord === bLord || (naturalRelation(gLord, bLord) === Relation.FRIEND && naturalRelation(bLord, gLord) === Relation.FRIEND);

  const varna = VARNA_RANK[g.sign]! >= VARNA_RANK[b.sign]! ? 1 : 0;
  const vashya = VASHYA_TABLE[vashyaGroup(b.sign, b.degree)]![vashyaGroup(g.sign, g.degree)]!;
  const tara = taraPoints(g.nakshatra, b.nakshatra);
  const yoni = YONI_TABLE[YONI_ORDER.indexOf(gInfo.yoni)]![YONI_ORDER.indexOf(bInfo.yoni)]!;
  const maitri = maitriPoints(gLord, bLord);
  const gana = GANA_TABLE[gInfo.gana][bInfo.gana];
  const dist = countFrom(b.sign, g.sign, 12);
  const back = countFrom(g.sign, b.sign, 12);
  const pair = [dist, back].sort((x, y) => x - y).join('/');
  const bhakootBad = ['2/12', '5/9', '6/8'].includes(pair);
  const bhakoot = bhakootBad ? 0 : 7;
  const sameNadi = nadiOf(g.nakshatra) === nadiOf(b.nakshatra);
  const nadi = sameNadi ? 0 : 8;

  const scores: [Koota, number][] = [
    [Koota.VARNA, varna],
    [Koota.VASHYA, vashya],
    [Koota.TARA, tara],
    [Koota.YONI, yoni],
    [Koota.GRAHA_MAITRI, maitri],
    [Koota.GANA, gana],
    [Koota.BHAKOOT, bhakoot],
    [Koota.NADI, nadi],
  ];
  const doshas: DoshaMark[] = [];
  if (sameNadi) {
    // Same nakshatra in different signs, or the same sign with different nakshatras, lifts Nadi dosha.
    const cancelled = (g.nakshatra === b.nakshatra) !== (g.sign === b.sign);
    doshas.push({ dosha: MatchDosha.NADI, cancelled });
  }
  if (bhakootBad) doshas.push({ dosha: MatchDosha.BHAKOOT, cancelled: lordsFriendly });
  if (gana <= 1) doshas.push({ dosha: MatchDosha.GANA, cancelled: maitri >= 4 });
  return Object.freeze({
    kootas: Object.freeze(scores.map(([koota, points]) => Object.freeze({ koota, points, max: KOOTA_MAX[koota] }))),
    total: scores.reduce((s, [, p]) => s + p, 0),
    doshas: Object.freeze(doshas),
  });
}

/** Manglik balance: both Manglik (or neither) is matched; one alone asks for care. */
export enum ManglikMatch {
  NEITHER,
  BOTH,
  ONE,
}

export const manglikMatch = (a: boolean, b: boolean): ManglikMatch =>
  a && b ? ManglikMatch.BOTH : a || b ? ManglikMatch.ONE : ManglikMatch.NEITHER;

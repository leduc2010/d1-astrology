import { mod } from '../util';
import { Graha } from './graha';

/** The 27 lunar mansions, 13°20′ each from 0° sidereal Aries; four padas of 3°20′ each. */
export const NAKSHATRAS = 27;
export const NAKSHATRA_SPAN = 360 / NAKSHATRAS;
export const PADA_SPAN = NAKSHATRA_SPAN / 4;

export enum Gana {
  DEVA,
  MANUSHYA,
  RAKSHASA,
}

/** The fourteen yoni animals. */
export enum Yoni {
  HORSE,
  ELEPHANT,
  SHEEP,
  SERPENT,
  DOG,
  CAT,
  RAT,
  COW,
  BUFFALO,
  TIGER,
  DEER,
  MONKEY,
  MONGOOSE,
  LION,
}

export interface NakshatraInfo {
  /** 0 = Ashwini … 26 = Revati. */
  readonly index: number;
  /** The graha ruling it, which also sets the Vimshottari dasha sequence. */
  readonly lord: Graha;
  readonly gana: Gana;
  readonly yoni: Yoni;
}

/** Lords repeat every nine nakshatras, starting from Ketu at Ashwini. */
export const VIMSHOTTARI_ORDER: readonly Graha[] = [
  Graha.KETU, Graha.VENUS, Graha.SUN, Graha.MOON, Graha.MARS, Graha.RAHU, Graha.JUPITER, Graha.SATURN, Graha.MERCURY,
];

const G = Gana;
const Y = Yoni;
/** Gana and yoni, Ashwini to Revati. */
const TABLE: readonly (readonly [Gana, Yoni])[] = [
  [G.DEVA, Y.HORSE],
  [G.MANUSHYA, Y.ELEPHANT],
  [G.RAKSHASA, Y.SHEEP],
  [G.MANUSHYA, Y.SERPENT],
  [G.DEVA, Y.SERPENT],
  [G.MANUSHYA, Y.DOG],
  [G.DEVA, Y.CAT],
  [G.DEVA, Y.SHEEP],
  [G.RAKSHASA, Y.CAT],
  [G.RAKSHASA, Y.RAT],
  [G.MANUSHYA, Y.RAT],
  [G.MANUSHYA, Y.COW],
  [G.DEVA, Y.BUFFALO],
  [G.RAKSHASA, Y.TIGER],
  [G.DEVA, Y.BUFFALO],
  [G.RAKSHASA, Y.TIGER],
  [G.DEVA, Y.DEER],
  [G.RAKSHASA, Y.DEER],
  [G.RAKSHASA, Y.DOG],
  [G.MANUSHYA, Y.MONKEY],
  [G.MANUSHYA, Y.MONGOOSE],
  [G.DEVA, Y.MONKEY],
  [G.RAKSHASA, Y.LION],
  [G.RAKSHASA, Y.HORSE],
  [G.MANUSHYA, Y.LION],
  [G.MANUSHYA, Y.COW],
  [G.DEVA, Y.ELEPHANT],
];

export const NAKSHATRA_INFO: readonly NakshatraInfo[] = TABLE.map(([gana, yoni], index) =>
  Object.freeze({ index, lord: VIMSHOTTARI_ORDER[index % 9]!, gana, yoni }),
);

export interface NakshatraPosition {
  readonly nakshatra: number;
  /** 1..4 */
  readonly pada: number;
  /** Share of the nakshatra already traversed, 0..1. */
  readonly progress: number;
  /** Degrees to the nearer edge of the nakshatra (small values mean a birth-time-sensitive placement). */
  readonly edgeDistance: number;
}

/** Nakshatra and pada of sidereal longitude [lon]. */
export function nakshatraOf(lon: number): NakshatraPosition {
  const l = mod(lon, 360);
  const nakshatra = Math.min(NAKSHATRAS - 1, Math.floor(l / NAKSHATRA_SPAN));
  const inside = l - nakshatra * NAKSHATRA_SPAN;
  return Object.freeze({
    nakshatra,
    pada: Math.min(4, Math.floor(inside / PADA_SPAN) + 1),
    progress: inside / NAKSHATRA_SPAN,
    edgeDistance: Math.min(inside, NAKSHATRA_SPAN - inside),
  });
}

import { angles, type GeoLocation } from '../astro/natal';
import { Planet, planetLongitude } from '../astro/planets';
import { mod } from '../util';
import { lahiriAyanamsa, meanLunarNode } from './ayanamsa';
import {
  combustionOrb,
  dignityOf,
  Graha,
  GRAHAS,
  RASHI_SPAN,
  RASHIS,
  rashiLord,
  SEVEN_GRAHAS,
  type Dignity,
} from './graha';
import { nakshatraOf, type NakshatraPosition } from './nakshatra';
import { Varga, vargaSign } from './varga';

/** A sidereal point: longitude, sign 0..11, degree inside the sign and nakshatra. */
export interface VedicPoint {
  readonly longitude: number;
  readonly sign: number;
  readonly degree: number;
  readonly nakshatra: NakshatraPosition;
}

export interface GrahaPosition extends VedicPoint {
  readonly graha: Graha;
  /** Degrees per day (negative when retrograde; the nodes always move backwards). */
  readonly speed: number;
  /** Retrograde; never set for the Sun, the Moon or the nodes (their motion is not a "vakri" state). */
  readonly retrograde: boolean;
  /** Within the combustion orb of the Sun. */
  readonly combust: boolean;
  readonly dignity: Dignity;
  /** Whole-sign house 1..12 from the lagna, or null without a birth time. */
  readonly house: number | null;
}

/**
 * A Vedic (Parashari) birth chart, sidereal with Lahiri ayanamsa, whole-sign houses and mean nodes.
 * [lagna] is null when the birth time or place is unknown; houses are then null too.
 */
export interface VedicChart {
  readonly jd: number;
  readonly ayanamsa: number;
  readonly lagna: VedicPoint | null;
  readonly grahas: ReadonlyMap<Graha, GrahaPosition>;
}

const PLANET_OF: ReadonlyMap<Graha, Planet> = new Map([
  [Graha.SUN, Planet.SUN],
  [Graha.MOON, Planet.MOON],
  [Graha.MARS, Planet.MARS],
  [Graha.MERCURY, Planet.MERCURY],
  [Graha.JUPITER, Planet.JUPITER],
  [Graha.VENUS, Planet.VENUS],
  [Graha.SATURN, Planet.SATURN],
]);

/** Half-width (days) of the window used to measure speed. */
const SPEED_STEP = 0.5;

function tropicalLongitude(graha: Graha, jd: number): number {
  if (graha === Graha.RAHU) return meanLunarNode(jd);
  if (graha === Graha.KETU) return mod(meanLunarNode(jd) + 180, 360);
  return planetLongitude(PLANET_OF.get(graha)!, jd);
}

/** Signed shortest difference b − a in degrees, in (−180, 180]. */
const delta = (a: number, b: number): number => {
  const d = mod(b - a, 360);
  return d > 180 ? d - 360 : d;
};

export function vedicPoint(siderealLongitude: number): VedicPoint {
  const longitude = mod(siderealLongitude, 360);
  const sign = Math.min(RASHIS - 1, Math.floor(longitude / RASHI_SPAN));
  return Object.freeze({ longitude, sign, degree: longitude - sign * RASHI_SPAN, nakshatra: nakshatraOf(longitude) });
}

/** Whole-sign house (1..12) of [sign] counted from [fromSign]. */
export const houseFrom = (sign: number, fromSign: number): number => mod(sign - fromSign, RASHIS) + 1;

/** The sign [house] (1..12) places away from [fromSign]. */
export const signFrom = (fromSign: number, house: number): number => mod(fromSign + house - 1, RASHIS);

/** Birth chart for the instant [jd] (UT); with [location] the lagna and houses are worked out. */
export function vedicChart(jd: number, location: GeoLocation | null): VedicChart {
  const ayanamsa = lahiriAyanamsa(jd);
  const lagna = location
    ? vedicPoint(angles(jd, location.latitude, location.longitude).ascendant - ayanamsa)
    : null;
  const sunLon = mod(tropicalLongitude(Graha.SUN, jd) - ayanamsa, 360);
  const grahas = new Map<Graha, GrahaPosition>();
  for (const graha of GRAHAS) {
    const point = vedicPoint(tropicalLongitude(graha, jd) - ayanamsa);
    const speed =
      delta(tropicalLongitude(graha, jd - SPEED_STEP), tropicalLongitude(graha, jd + SPEED_STEP)) / (2 * SPEED_STEP);
    const canRetro = graha !== Graha.SUN && graha !== Graha.MOON && graha !== Graha.RAHU && graha !== Graha.KETU;
    const retrograde = canRetro && speed < 0;
    const orb = combustionOrb(graha, retrograde);
    grahas.set(
      graha,
      Object.freeze({
        ...point,
        graha,
        speed,
        retrograde,
        combust: orb !== null && Math.abs(delta(sunLon, point.longitude)) < orb,
        dignity: dignityOf(graha, point.sign, point.degree),
        house: lagna ? houseFrom(point.sign, lagna.sign) : null,
      }),
    );
  }
  return Object.freeze({ jd, ayanamsa, lagna, grahas });
}

export const grahaOf = (chart: VedicChart, graha: Graha): GrahaPosition => chart.grahas.get(graha)!;

/** Sign of every graha (and of the lagna, when known) in [varga]. */
export interface VargaChart {
  readonly varga: Varga;
  readonly lagnaSign: number | null;
  readonly signs: ReadonlyMap<Graha, number>;
}

export function vargaChart(chart: VedicChart, varga: Varga): VargaChart {
  return Object.freeze({
    varga,
    lagnaSign: chart.lagna ? vargaSign(chart.lagna.longitude, varga) : null,
    signs: new Map([...chart.grahas].map(([g, p]) => [g, vargaSign(p.longitude, varga)] as const)),
  });
}

/** In the same sign in D1 and D9 (vargottama): a notably steady placement. */
export function isVargottama(chart: VedicChart, graha: Graha): boolean {
  const p = grahaOf(chart, graha);
  return vargaSign(p.longitude, Varga.D9) === p.sign;
}

/** Jaimini chara karakas in the seven-karaka scheme (Rahu excluded), highest degree first. */
export enum Karaka {
  ATMA,
  AMATYA,
  BHRATRI,
  MATRI,
  PUTRA,
  GNATI,
  DARA,
}

/** Karaka → graha: the higher the degree inside its sign, the earlier the karaka (ties keep table order). */
export function charaKarakas(chart: VedicChart): ReadonlyMap<Karaka, Graha> {
  const ranked = [...SEVEN_GRAHAS].sort((a, b) => grahaOf(chart, b).degree - grahaOf(chart, a).degree);
  return new Map(ranked.map((g, i) => [i as Karaka, g] as const));
}

/**
 * Arudha (pada) of the house whose sign is [houseSign]: count from the house to its lord, then the
 * same count again from the lord. Landing in the house itself or the 7th from it moves to the
 * 10th from there.
 */
export function arudhaSign(chart: VedicChart, houseSign: number): number {
  const lordSign = grahaOf(chart, rashiLord(houseSign)).sign;
  const count = houseFrom(lordSign, houseSign);
  const arudha = signFrom(lordSign, count);
  if (arudha === houseSign || arudha === signFrom(houseSign, 7)) return signFrom(arudha, 10);
  return arudha;
}

/** Upapada lagna: the arudha of the 12th house. Null without a lagna. */
export function upapadaSign(chart: VedicChart): number | null {
  return chart.lagna ? arudhaSign(chart, signFrom(chart.lagna.sign, 12)) : null;
}

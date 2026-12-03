import { aspectBetween, houseOfPosition, type NatalChart, zodiacPosition, type ZodiacPosition } from '../astro/natal';
import { Planet, PLANETS } from '../astro/planets';
import { mod } from '../util';
import { aspectWeight, type CrossAspect } from './synastry';

/**
 * Western synastry beyond the four axes of synastry.ts (the Kotlin port). RN-only.
 * - Every cross aspect between the two charts, strongest first.
 * - House overlays: which of a person's planets fall in which houses of the other (needs the
 *   other's birth time; houses 5, 7 and 8 matter most for love).
 * - The composite chart's Sun, Moon and Venus (midpoints of the two charts).
 */

/** Relative weight of each planet in a relationship reading (personal planets first). */
const PLANET_WEIGHT: Readonly<Record<Planet, number>> = {
  [Planet.SUN]: 1,
  [Planet.MOON]: 1,
  [Planet.VENUS]: 1,
  [Planet.MARS]: 0.9,
  [Planet.MERCURY]: 0.7,
  [Planet.JUPITER]: 0.6,
  [Planet.SATURN]: 0.8,
};

export const crossAspectStrength = (a: CrossAspect): number =>
  aspectWeight(a) * PLANET_WEIGHT[a.first] * PLANET_WEIGHT[a.second];

/** All cross aspects ([first] from chart [a], [second] from chart [b]), strongest first. */
export function crossAspects(a: NatalChart, b: NatalChart): readonly CrossAspect[] {
  const out: CrossAspect[] = [];
  for (const p of PLANETS) {
    for (const q of PLANETS) {
      const x = a.planets.get(p);
      const y = b.planets.get(q);
      if (!x || !y) continue;
      const hit = aspectBetween(x.longitude, y.longitude);
      if (hit) out.push(Object.freeze({ first: p, second: q, kind: hit.kind, orb: hit.orb }));
    }
  }
  return Object.freeze(out.sort((u, v) => crossAspectStrength(v) - crossAspectStrength(u)));
}

export interface HouseOverlay {
  readonly planet: Planet;
  /** Whole-sign house of the other chart (1..12). */
  readonly house: number;
}

/** Where [a]'s planets fall in [b]'s houses; empty when [b] has no birth time. */
export function houseOverlays(a: NatalChart, b: NatalChart): readonly HouseOverlay[] {
  if (!b.ascendant) return [];
  return Object.freeze(
    PLANETS.flatMap((p) => {
      const pos = a.planets.get(p);
      const house = pos ? houseOfPosition(b, pos) : null;
      return house === null ? [] : [Object.freeze({ planet: p, house })];
    }),
  );
}

/** Houses that speak of love, partnership and intimacy. */
export const RELATIONSHIP_HOUSES: readonly number[] = [5, 7, 8];

/** Midpoint of two longitudes on the shorter arc. */
export function midpoint(x: number, y: number): number {
  const d = mod(y - x, 360);
  return d <= 180 ? mod(x + d / 2, 360) : mod(y + (360 - d) / 2, 360);
}

export interface CompositeCore {
  readonly sun: ZodiacPosition;
  readonly moon: ZodiacPosition;
  readonly venus: ZodiacPosition;
}

/** The composite chart's Sun, Moon and Venus. */
export function compositeCore(a: NatalChart, b: NatalChart): CompositeCore {
  const mid = (p: Planet) => zodiacPosition(midpoint(a.planets.get(p)!.longitude, b.planets.get(p)!.longitude));
  return Object.freeze({ sun: mid(Planet.SUN), moon: mid(Planet.MOON), venus: mid(Planet.VENUS) });
}

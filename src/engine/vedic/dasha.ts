import { Graha } from './graha';
import { nakshatraOf, VIMSHOTTARI_ORDER, NAKSHATRA_INFO } from './nakshatra';

/** Vimshottari period of each graha in years (120 in all). */
const YEARS: ReadonlyMap<Graha, number> = new Map([
  [Graha.KETU, 7],
  [Graha.VENUS, 20],
  [Graha.SUN, 6],
  [Graha.MOON, 10],
  [Graha.MARS, 7],
  [Graha.RAHU, 18],
  [Graha.JUPITER, 16],
  [Graha.SATURN, 19],
  [Graha.MERCURY, 17],
]);

export const VIMSHOTTARI_TOTAL_YEARS = 120;
/** Year length used for dasha dates (Julian year, as most Vedic software does by default). */
export const DASHA_YEAR_DAYS = 365.25;

export const dashaYears = (graha: Graha): number => YEARS.get(graha)!;

export interface DashaPeriod {
  readonly lord: Graha;
  readonly startJd: number;
  readonly endJd: number;
}

export interface Mahadasha extends DashaPeriod {
  readonly antardashas: readonly DashaPeriod[];
}

const next = (graha: Graha, steps: number): Graha =>
  VIMSHOTTARI_ORDER[(VIMSHOTTARI_ORDER.indexOf(graha) + steps) % VIMSHOTTARI_ORDER.length]!;

function antardashas(lord: Graha, startJd: number): DashaPeriod[] {
  const total = dashaYears(lord) * DASHA_YEAR_DAYS;
  const out: DashaPeriod[] = [];
  let at = startJd;
  for (let i = 0; i < VIMSHOTTARI_ORDER.length; i++) {
    const sub = next(lord, i);
    const days = (total * dashaYears(sub)) / VIMSHOTTARI_TOTAL_YEARS;
    out.push(Object.freeze({ lord: sub, startJd: at, endJd: at + days }));
    at += days;
  }
  return out;
}

/**
 * Vimshottari mahadashas from the one running at birth (which started before [birthJd], by the
 * share of the Moon's nakshatra already traversed) through [cycles] × 120 years.
 */
export function vimshottari(moonSiderealLongitude: number, birthJd: number, cycles = 1): readonly Mahadasha[] {
  const { nakshatra, progress } = nakshatraOf(moonSiderealLongitude);
  const first = NAKSHATRA_INFO[nakshatra]!.lord;
  let at = birthJd - progress * dashaYears(first) * DASHA_YEAR_DAYS;
  const out: Mahadasha[] = [];
  for (let i = 0; i < VIMSHOTTARI_ORDER.length * cycles; i++) {
    const lord = next(first, i);
    const end = at + dashaYears(lord) * DASHA_YEAR_DAYS;
    out.push(Object.freeze({ lord, startJd: at, endJd: end, antardashas: Object.freeze(antardashas(lord, at)) }));
    at = end;
  }
  return Object.freeze(out);
}

/** Years of the birth mahadasha still to run at birth (the "dasha balance"). */
export function dashaBalanceYears(moonSiderealLongitude: number): number {
  const { nakshatra, progress } = nakshatraOf(moonSiderealLongitude);
  return (1 - progress) * dashaYears(NAKSHATRA_INFO[nakshatra]!.lord);
}

/** The mahadasha and antardasha running at [jd], or null outside the table. */
export function dashaAt(
  dashas: readonly Mahadasha[],
  jd: number,
): { mahadasha: Mahadasha; antardasha: DashaPeriod } | null {
  const md = dashas.find((d) => jd >= d.startJd && jd < d.endJd);
  if (!md) return null;
  const ad = md.antardashas.find((d) => jd >= d.startJd && jd < d.endJd) ?? md.antardashas[md.antardashas.length - 1]!;
  return { mahadasha: md, antardasha: ad };
}

/**
 * Lahiri (Chitrapaksha) ayanamsa, the sidereal offset used by Indian (Vedic) astrology.
 *
 * Defined like Swiss Ephemeris `SE_SIDM_LAHIRI`: 23.245524743° at JD 2435553.5, carried forward
 * by the IAU 2006 general precession in longitude. Only the published constants are used; no
 * Swiss Ephemeris code or data is bundled. Agrees with Swiss Ephemeris to about 0.13″ between
 * 1900 and 2100 (see `vedic.test.ts`).
 */

const J2000 = 2451545.0;
const DAYS_PER_CENTURY = 36525.0;
const LAHIRI_EPOCH_JD = 2435553.5;
const LAHIRI_AT_EPOCH = 23.245524743;
const ARCSEC_PER_DEGREE = 3600.0;

/** IAU 2006 general precession in longitude p_A, in arcseconds, for [t] Julian centuries from J2000. */
function generalPrecession(t: number): number {
  return 5028.796195 * t + 1.1054348 * t ** 2 + 0.00007964 * t ** 3 - 0.000023857 * t ** 4 - 0.0000000383 * t ** 5;
}

const centuries = (jd: number): number => (jd - J2000) / DAYS_PER_CENTURY;

const PRECESSION_AT_EPOCH = generalPrecession(centuries(LAHIRI_EPOCH_JD));

/** Lahiri ayanamsa in degrees at the instant [jd] (UT is close enough: ΔT moves it by < 0.01″). */
export function lahiriAyanamsa(jd: number): number {
  return LAHIRI_AT_EPOCH + (generalPrecession(centuries(jd)) - PRECESSION_AT_EPOCH) / ARCSEC_PER_DEGREE;
}

/**
 * Mean longitude of the Moon's ascending node (tropical, degrees) from Meeus, Astronomical
 * Algorithms ch. 47. Rahu is this node; Ketu sits opposite it.
 */
export function meanLunarNode(jd: number): number {
  const t = centuries(jd);
  const omega = 125.0445479 - 1934.1362891 * t + 0.0020754 * t ** 2 + t ** 3 / 467441 - t ** 4 / 60616000;
  return ((omega % 360) + 360) % 360;
}

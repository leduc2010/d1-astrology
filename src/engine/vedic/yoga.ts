import { mod } from '../util';
import { debilitationSign, Dignity, dignityOf, exaltationSign, Graha, isStrong, rashiLord, SEVEN_GRAHAS } from './graha';
import { grahaOf, houseFrom, signFrom, type VedicChart } from './kundli';
import { Varga, vargaSign } from './varga';

/**
 * Yogas (combinations) and doshas scanned on the D1 chart, from the list in the Vedic content brief.
 * Each rule returns the grahas and houses that form it, so a reading can say why it is there.
 */
export enum Yoga {
  RUCHAKA,
  BHADRA,
  HAMSA,
  MALAVYA,
  SASA,
  KENDRA_TRIKONA_RAJA,
  NEECHA_BHANGA_RAJA,
  VIPAREETA_RAJA,
  DHANA,
  LAKSHMI,
  GAJAKESARI,
  SUNAPHA,
  ANAPHA,
  DURUDHARA,
  KEMADRUMA,
  BUDHADITYA,
  KALA_SARPA,
  MANGLIK,
  PITRU,
}

export enum YogaGroup {
  MAHAPURUSHA,
  RAJA,
  DHANA,
  CHANDRA,
  SURYA,
  DOSHA,
}

export const YOGA_GROUP: ReadonlyMap<Yoga, YogaGroup> = new Map([
  [Yoga.RUCHAKA, YogaGroup.MAHAPURUSHA],
  [Yoga.BHADRA, YogaGroup.MAHAPURUSHA],
  [Yoga.HAMSA, YogaGroup.MAHAPURUSHA],
  [Yoga.MALAVYA, YogaGroup.MAHAPURUSHA],
  [Yoga.SASA, YogaGroup.MAHAPURUSHA],
  [Yoga.KENDRA_TRIKONA_RAJA, YogaGroup.RAJA],
  [Yoga.NEECHA_BHANGA_RAJA, YogaGroup.RAJA],
  [Yoga.VIPAREETA_RAJA, YogaGroup.RAJA],
  [Yoga.DHANA, YogaGroup.DHANA],
  [Yoga.LAKSHMI, YogaGroup.DHANA],
  [Yoga.GAJAKESARI, YogaGroup.CHANDRA],
  [Yoga.SUNAPHA, YogaGroup.CHANDRA],
  [Yoga.ANAPHA, YogaGroup.CHANDRA],
  [Yoga.DURUDHARA, YogaGroup.CHANDRA],
  [Yoga.KEMADRUMA, YogaGroup.CHANDRA],
  [Yoga.BUDHADITYA, YogaGroup.SURYA],
  [Yoga.KALA_SARPA, YogaGroup.DOSHA],
  [Yoga.MANGLIK, YogaGroup.DOSHA],
  [Yoga.PITRU, YogaGroup.DOSHA],
]);

export interface YogaMatch {
  readonly yoga: Yoga;
  /** The grahas that form it. */
  readonly grahas: readonly Graha[];
  /** Houses involved, counted from the lagna (or from the Moon when [fromMoon]). */
  readonly houses: readonly number[];
  /** Counted from the Moon rather than the lagna. */
  readonly fromMoon: boolean;
  /** Base weight of the rule, 1..3 (higher is more pronounced). */
  readonly strength: number;
  readonly involvesLagnaLord: boolean;
  readonly involvesMoon: boolean;
  /** Its grahas keep their sign or a strong dignity in D9 (the brief's "repeats in D9"). */
  readonly confirmedInD9: boolean;
}

const KENDRAS = [1, 4, 7, 10] as const;
const TRIKONAS = [1, 5, 9] as const;
const DUSTHANAS = [6, 8, 12] as const;

const MAHAPURUSHA: ReadonlyMap<Graha, Yoga> = new Map([
  [Graha.MARS, Yoga.RUCHAKA],
  [Graha.MERCURY, Yoga.BHADRA],
  [Graha.JUPITER, Yoga.HAMSA],
  [Graha.VENUS, Yoga.MALAVYA],
  [Graha.SATURN, Yoga.SASA],
]);

/** Houses (counted from a graha) its full Vedic drishti reaches. */
function aspectHouses(graha: Graha): readonly number[] {
  switch (graha) {
    case Graha.MARS:
      return [4, 7, 8];
    case Graha.JUPITER:
      return [5, 7, 9];
    case Graha.SATURN:
      return [3, 7, 10];
    default:
      return [7];
  }
}

/** [graha] in [fromSign] casts its drishti on [sign]. */
export const drishtiReaches = (graha: Graha, fromSign: number, sign: number): boolean =>
  aspectHouses(graha).includes(houseFrom(sign, fromSign));

/** Sambandha: conjunction, mutual aspect or sign exchange between two grahas. */
export function connected(chart: VedicChart, a: Graha, b: Graha): boolean {
  if (a === b) return false;
  const sa = grahaOf(chart, a).sign;
  const sb = grahaOf(chart, b).sign;
  if (sa === sb) return true;
  if (drishtiReaches(a, sa, sb) && drishtiReaches(b, sb, sa)) return true;
  return rashiLord(sa) === b && rashiLord(sb) === a;
}

/** Lord of [house] counted from the lagna. */
const houseLord = (lagnaSign: number, house: number): Graha => rashiLord(signFrom(lagnaSign, house));

function confirmedInD9(chart: VedicChart, grahas: readonly Graha[]): boolean {
  return (
    grahas.length > 0 &&
    grahas.every((g) => {
      const p = grahaOf(chart, g);
      const d9 = vargaSign(p.longitude, Varga.D9);
      return d9 === p.sign || isStrong(dignityOf(g, d9, 15));
    })
  );
}

function match(
  chart: VedicChart,
  yoga: Yoga,
  grahas: readonly Graha[],
  houses: readonly number[],
  strength: number,
  fromMoon = false,
): YogaMatch {
  const lagnaLord = chart.lagna ? rashiLord(chart.lagna.sign) : null;
  return Object.freeze({
    yoga,
    grahas: Object.freeze([...grahas]),
    houses: Object.freeze([...houses]),
    fromMoon,
    strength,
    involvesLagnaLord: lagnaLord !== null && grahas.includes(lagnaLord),
    involvesMoon: grahas.includes(Graha.MOON),
    confirmedInD9: confirmedInD9(chart, grahas),
  });
}

function mahapurusha(chart: VedicChart): YogaMatch[] {
  const moonSign = grahaOf(chart, Graha.MOON).sign;
  const out: YogaMatch[] = [];
  for (const [graha, yoga] of MAHAPURUSHA) {
    const p = grahaOf(chart, graha);
    if (!isStrong(p.dignity)) continue;
    const fromLagna = chart.lagna ? houseFrom(p.sign, chart.lagna.sign) : null;
    const fromMoon = houseFrom(p.sign, moonSign);
    const exalted = p.dignity === Dignity.EXALTED ? 1 : 0;
    if (fromLagna !== null && (KENDRAS as readonly number[]).includes(fromLagna)) {
      out.push(match(chart, yoga, [graha], [fromLagna], 2 + exalted));
    } else if ((KENDRAS as readonly number[]).includes(fromMoon)) {
      out.push(match(chart, yoga, [graha], [fromMoon], 1 + exalted, true));
    }
  }
  return out;
}

function kendraTrikona(chart: VedicChart, lagnaSign: number): YogaMatch[] {
  const out: YogaMatch[] = [];
  const seen = new Set<string>();
  for (const k of KENDRAS) {
    for (const t of TRIKONAS) {
      if (k === 1 && t === 1) continue;
      const a = houseLord(lagnaSign, k);
      const b = houseLord(lagnaSign, t);
      // One graha ruling a kendra and a trikona (other than the lagna) is a yogakaraka on its own.
      const single = a === b && k !== 1 && t !== 1;
      if (!single && !connected(chart, a, b)) continue;
      const key = [a, b].sort().join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(match(chart, Yoga.KENDRA_TRIKONA_RAJA, single ? [a] : [a, b], [k, t], single ? 3 : 2));
    }
  }
  return out;
}

function neechaBhanga(chart: VedicChart): YogaMatch[] {
  const moonSign = grahaOf(chart, Graha.MOON).sign;
  const inKendra = (g: Graha): boolean => {
    const s = grahaOf(chart, g).sign;
    const fromLagna = chart.lagna ? houseFrom(s, chart.lagna.sign) : null;
    return (
      (fromLagna !== null && (KENDRAS as readonly number[]).includes(fromLagna)) ||
      (KENDRAS as readonly number[]).includes(houseFrom(s, moonSign))
    );
  };
  const out: YogaMatch[] = [];
  for (const g of SEVEN_GRAHAS) {
    const p = grahaOf(chart, g);
    if (p.dignity !== Dignity.DEBILITATED) continue;
    const debLord = rashiLord(debilitationSign(g));
    const exLord = rashiLord(exaltationSign(g));
    const helpers = [debLord, exLord].filter((h) => h !== g && inKendra(h));
    const exaltedInD9 = vargaSign(p.longitude, Varga.D9) === exaltationSign(g);
    if (helpers.length === 0 && !exaltedInD9) continue;
    const house = chart.lagna ? houseFrom(p.sign, chart.lagna.sign) : houseFrom(p.sign, moonSign);
    out.push(match(chart, Yoga.NEECHA_BHANGA_RAJA, [g, ...new Set(helpers)], [house], 2 + (exaltedInD9 ? 1 : 0), !chart.lagna));
  }
  return out;
}

function vipareeta(chart: VedicChart, lagnaSign: number): YogaMatch[] {
  const lords: Graha[] = [];
  const houses: number[] = [];
  for (const h of DUSTHANAS) {
    const lord = houseLord(lagnaSign, h);
    const at = houseFrom(grahaOf(chart, lord).sign, lagnaSign);
    if ((DUSTHANAS as readonly number[]).includes(at) && !lords.includes(lord)) {
      lords.push(lord);
      houses.push(h);
    }
  }
  return lords.length === 0 ? [] : [match(chart, Yoga.VIPAREETA_RAJA, lords, houses, lords.length > 1 ? 3 : 2)];
}

function dhana(chart: VedicChart, lagnaSign: number): YogaMatch[] {
  const out: YogaMatch[] = [];
  const seen = new Set<string>();
  for (const w of [2, 11]) {
    for (const t of TRIKONAS) {
      const a = houseLord(lagnaSign, w);
      const b = houseLord(lagnaSign, t);
      if (!connected(chart, a, b)) continue;
      const key = [a, b].sort().join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(match(chart, Yoga.DHANA, [a, b], [w, t], 2));
    }
  }
  return out;
}

function lakshmi(chart: VedicChart, lagnaSign: number): YogaMatch[] {
  const ninth = houseLord(lagnaSign, 9);
  const p9 = grahaOf(chart, ninth);
  const at9 = houseFrom(p9.sign, lagnaSign);
  const goodHouse = [1, 4, 5, 7, 9, 10].includes(at9);
  const lagnaLord = grahaOf(chart, rashiLord(lagnaSign));
  const lagnaOk =
    lagnaLord.dignity !== Dignity.DEBILITATED &&
    !(DUSTHANAS as readonly number[]).includes(houseFrom(lagnaLord.sign, lagnaSign));
  const venus = grahaOf(chart, Graha.VENUS);
  const venusOk = venus.dignity !== Dignity.DEBILITATED && !venus.combust;
  if (!(isStrong(p9.dignity) && goodHouse && lagnaOk && venusOk)) return [];
  return [match(chart, Yoga.LAKSHMI, [...new Set([ninth, lagnaLord.graha, Graha.VENUS])], [9, at9], 3)];
}

/** Grahas that count around the Moon: not the Sun, the nodes or the Moon itself. */
const MOON_NEIGHBOURS: readonly Graha[] = [Graha.MARS, Graha.MERCURY, Graha.JUPITER, Graha.VENUS, Graha.SATURN];

function chandra(chart: VedicChart): YogaMatch[] {
  const moonSign = grahaOf(chart, Graha.MOON).sign;
  const out: YogaMatch[] = [];
  const jupiter = grahaOf(chart, Graha.JUPITER);
  const jFromMoon = houseFrom(jupiter.sign, moonSign);
  if ((KENDRAS as readonly number[]).includes(jFromMoon)) {
    const weak = jupiter.dignity === Dignity.DEBILITATED || jupiter.combust;
    out.push(match(chart, Yoga.GAJAKESARI, [Graha.MOON, Graha.JUPITER], [jFromMoon], weak ? 1 : 2, true));
  }
  const in2 = MOON_NEIGHBOURS.filter((g) => houseFrom(grahaOf(chart, g).sign, moonSign) === 2);
  const in12 = MOON_NEIGHBOURS.filter((g) => houseFrom(grahaOf(chart, g).sign, moonSign) === 12);
  if (in2.length > 0 && in12.length > 0) {
    out.push(match(chart, Yoga.DURUDHARA, [Graha.MOON, ...in2, ...in12], [2, 12], 2, true));
  } else if (in2.length > 0) {
    out.push(match(chart, Yoga.SUNAPHA, [Graha.MOON, ...in2], [2], 1, true));
  } else if (in12.length > 0) {
    out.push(match(chart, Yoga.ANAPHA, [Graha.MOON, ...in12], [12], 1, true));
  } else {
    // Kemadruma: nobody beside the Moon, with it, or in a kendra from it.
    const company = MOON_NEIGHBOURS.some((g) =>
      [1, 4, 7, 10].includes(houseFrom(grahaOf(chart, g).sign, moonSign)),
    );
    if (!company) out.push(match(chart, Yoga.KEMADRUMA, [Graha.MOON], [2, 12], 2, true));
  }
  return out;
}

/** Mercury closer than this to the Sun is too deeply combust for Budhaditya. */
const BUDHADITYA_MIN_SEPARATION = 5;

function budhaditya(chart: VedicChart): YogaMatch[] {
  const sun = grahaOf(chart, Graha.SUN);
  const mercury = grahaOf(chart, Graha.MERCURY);
  if (sun.sign !== mercury.sign) return [];
  const sep = Math.abs(mod(mercury.longitude - sun.longitude + 180, 360) - 180);
  if (sep < BUDHADITYA_MIN_SEPARATION) return [];
  const house = chart.lagna ? houseFrom(sun.sign, chart.lagna.sign) : houseFrom(sun.sign, grahaOf(chart, Graha.MOON).sign);
  return [match(chart, Yoga.BUDHADITYA, [Graha.SUN, Graha.MERCURY], [house], 2, !chart.lagna)];
}

function kalaSarpa(chart: VedicChart): YogaMatch[] {
  const rahu = grahaOf(chart, Graha.RAHU).longitude;
  const sides = SEVEN_GRAHAS.map((g) => mod(grahaOf(chart, g).longitude - rahu, 360) < 180);
  if (!(sides.every(Boolean) || sides.every((s) => !s))) return [];
  const house = chart.lagna ? houseFrom(grahaOf(chart, Graha.RAHU).sign, chart.lagna.sign) : 0;
  return [match(chart, Yoga.KALA_SARPA, [Graha.RAHU, Graha.KETU], house ? [house] : [], 3)];
}

const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];

function manglik(chart: VedicChart): YogaMatch[] {
  const mars = grahaOf(chart, Graha.MARS);
  const ref = chart.lagna ? chart.lagna.sign : grahaOf(chart, Graha.MOON).sign;
  const house = houseFrom(mars.sign, ref);
  if (!MANGLIK_HOUSES.includes(house)) return [];
  // Mars in its own or exaltation sign is held to carry the heat more steadily.
  return [match(chart, Yoga.MANGLIK, [Graha.MARS], [house], isStrong(mars.dignity) ? 1 : 2, !chart.lagna)];
}

function pitru(chart: VedicChart): YogaMatch[] {
  const sun = grahaOf(chart, Graha.SUN);
  const malefics = [Graha.RAHU, Graha.KETU, Graha.SATURN];
  const withSun = malefics.filter((g) => grahaOf(chart, g).sign === sun.sign);
  const inNinth = chart.lagna ? malefics.filter((g) => houseFrom(grahaOf(chart, g).sign, chart.lagna!.sign) === 9) : [];
  if (withSun.length === 0 && inNinth.length === 0) return [];
  const grahas = [...new Set([...(withSun.length ? [Graha.SUN, ...withSun] : []), ...inNinth])];
  const houses = [...(withSun.length && chart.lagna ? [houseFrom(sun.sign, chart.lagna.sign)] : []), ...(inNinth.length ? [9] : [])];
  return [match(chart, Yoga.PITRU, grahas, houses, withSun.length && inNinth.length ? 3 : 2)];
}

/** Every yoga and dosha present on [chart]. Lagna-based rules are skipped without a birth time. */
export function detectYogas(chart: VedicChart): readonly YogaMatch[] {
  const lagna = chart.lagna?.sign ?? null;
  return Object.freeze([
    ...mahapurusha(chart),
    ...(lagna !== null ? kendraTrikona(chart, lagna) : []),
    ...neechaBhanga(chart),
    ...(lagna !== null ? vipareeta(chart, lagna) : []),
    ...(lagna !== null ? dhana(chart, lagna) : []),
    ...(lagna !== null ? lakshmi(chart, lagna) : []),
    ...chandra(chart),
    ...budhaditya(chart),
    ...kalaSarpa(chart),
    ...manglik(chart),
    ...pitru(chart),
  ]);
}

/** Ranking used to pick the few yogas worth reading (the brief: lagna lord, Moon or D9 first). */
export function yogaScore(m: YogaMatch): number {
  return m.strength + (m.involvesLagnaLord ? 2 : 0) + (m.involvesMoon ? 1 : 0) + (m.confirmedInD9 ? 1 : 0);
}

/**
 * At most [limit] yogas, one per kind, strongest first. Ties keep the order of [Yoga], so the same
 * chart always gives the same pick.
 */
export function topYogas(chart: VedicChart, limit = 3): readonly YogaMatch[] {
  const best = new Map<Yoga, YogaMatch>();
  for (const m of detectYogas(chart)) {
    const prev = best.get(m.yoga);
    if (!prev || yogaScore(m) > yogaScore(prev)) best.set(m.yoga, m);
  }
  return Object.freeze(
    [...best.values()].sort((a, b) => yogaScore(b) - yogaScore(a) || a.yoga - b.yoga).slice(0, limit),
  );
}

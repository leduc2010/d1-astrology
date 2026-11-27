/**
 * The nine grahas of Vedic astrology and their classical (Parashari) tables: sign lordship,
 * dignity and natural friendship. Signs are 0 = Aries … 11 = Pisces (sidereal).
 */

/** The nine grahas in their traditional order. */
export enum Graha {
  SUN,
  MOON,
  MARS,
  MERCURY,
  JUPITER,
  VENUS,
  SATURN,
  RAHU,
  KETU,
}

export const GRAHAS: readonly Graha[] = [
  Graha.SUN, Graha.MOON, Graha.MARS, Graha.MERCURY, Graha.JUPITER, Graha.VENUS, Graha.SATURN, Graha.RAHU, Graha.KETU,
];

/** The seven visible grahas (no shadow planets): the ones that own signs and become karakas. */
export const SEVEN_GRAHAS: readonly Graha[] = GRAHAS.slice(0, 7);

export const RASHIS = 12;
export const RASHI_SPAN = 30;

/** Sign lords, Aries to Pisces (the classical single lord; Rahu/Ketu co-lordship is not used). */
const RASHI_LORD: readonly Graha[] = [
  Graha.MARS, Graha.VENUS, Graha.MERCURY, Graha.MOON, Graha.SUN, Graha.MERCURY,
  Graha.VENUS, Graha.MARS, Graha.JUPITER, Graha.SATURN, Graha.SATURN, Graha.JUPITER,
];

export const rashiLord = (sign: number): Graha => RASHI_LORD[((sign % RASHIS) + RASHIS) % RASHIS]!;

/** Signs ruled by [graha] (none for Rahu and Ketu). */
export function ownSigns(graha: Graha): readonly number[] {
  return RASHI_LORD.flatMap((lord, sign) => (lord === graha ? [sign] : []));
}

export enum Dignity {
  EXALTED,
  MOOLATRIKONA,
  OWN,
  FRIEND,
  NEUTRAL,
  ENEMY,
  DEBILITATED,
}

/** Exaltation sign per graha (debilitation is the opposite sign). Nodes follow the common Taurus/Scorpio view. */
const EXALTATION_SIGN: ReadonlyMap<Graha, number> = new Map([
  [Graha.SUN, 0],
  [Graha.MOON, 1],
  [Graha.MARS, 9],
  [Graha.MERCURY, 5],
  [Graha.JUPITER, 3],
  [Graha.VENUS, 11],
  [Graha.SATURN, 6],
  [Graha.RAHU, 1],
  [Graha.KETU, 7],
]);

/** Deepest exaltation degree within the exaltation sign. */
const EXALTATION_DEGREE: ReadonlyMap<Graha, number> = new Map([
  [Graha.SUN, 10],
  [Graha.MOON, 3],
  [Graha.MARS, 28],
  [Graha.MERCURY, 15],
  [Graha.JUPITER, 5],
  [Graha.VENUS, 27],
  [Graha.SATURN, 20],
]);

/** Moolatrikona sign and degree range [from, to). */
const MOOLATRIKONA: ReadonlyMap<Graha, readonly [number, number, number]> = new Map([
  [Graha.SUN, [4, 0, 20] as const],
  [Graha.MOON, [1, 3, 30] as const],
  [Graha.MARS, [0, 0, 12] as const],
  [Graha.MERCURY, [5, 15, 20] as const],
  [Graha.JUPITER, [8, 0, 10] as const],
  [Graha.VENUS, [6, 0, 15] as const],
  [Graha.SATURN, [10, 0, 20] as const],
]);

export const exaltationSign = (graha: Graha): number => EXALTATION_SIGN.get(graha)!;
export const debilitationSign = (graha: Graha): number => (exaltationSign(graha) + 6) % RASHIS;
export const exaltationDegree = (graha: Graha): number | undefined => EXALTATION_DEGREE.get(graha);

export enum Relation {
  FRIEND,
  NEUTRAL,
  ENEMY,
}

/** Natural (naisargika) friends and enemies of the seven grahas; everyone else is neutral. */
const NATURAL: ReadonlyMap<Graha, { friends: readonly Graha[]; enemies: readonly Graha[] }> = new Map([
  [Graha.SUN, { friends: [Graha.MOON, Graha.MARS, Graha.JUPITER], enemies: [Graha.VENUS, Graha.SATURN] }],
  [Graha.MOON, { friends: [Graha.SUN, Graha.MERCURY], enemies: [] }],
  [Graha.MARS, { friends: [Graha.SUN, Graha.MOON, Graha.JUPITER], enemies: [Graha.MERCURY] }],
  [Graha.MERCURY, { friends: [Graha.SUN, Graha.VENUS], enemies: [Graha.MOON] }],
  [Graha.JUPITER, { friends: [Graha.SUN, Graha.MOON, Graha.MARS], enemies: [Graha.MERCURY, Graha.VENUS] }],
  [Graha.VENUS, { friends: [Graha.MERCURY, Graha.SATURN], enemies: [Graha.SUN, Graha.MOON] }],
  [Graha.SATURN, { friends: [Graha.MERCURY, Graha.VENUS], enemies: [Graha.SUN, Graha.MOON, Graha.MARS] }],
]);

/** How [graha] naturally regards [other] (neutral for the nodes). */
export function naturalRelation(graha: Graha, other: Graha): Relation {
  const table = NATURAL.get(graha);
  if (!table) return Relation.NEUTRAL;
  if (table.friends.includes(other)) return Relation.FRIEND;
  if (table.enemies.includes(other)) return Relation.ENEMY;
  return Relation.NEUTRAL;
}

/**
 * Dignity of [graha] at [degree] (0–30) in [sign]. Exaltation and debilitation hold for the whole
 * sign; moolatrikona only inside its degree range; otherwise own sign, or the natural relation to
 * the sign's lord. The nodes are only exalted, debilitated or neutral.
 */
export function dignityOf(graha: Graha, sign: number, degree: number): Dignity {
  if (sign === exaltationSign(graha)) return Dignity.EXALTED;
  if (sign === debilitationSign(graha)) return Dignity.DEBILITATED;
  if (graha === Graha.RAHU || graha === Graha.KETU) return Dignity.NEUTRAL;
  const mt = MOOLATRIKONA.get(graha);
  if (mt && mt[0] === sign && degree >= mt[1] && degree < mt[2]) return Dignity.MOOLATRIKONA;
  const lord = rashiLord(sign);
  if (lord === graha) return Dignity.OWN;
  switch (naturalRelation(graha, lord)) {
    case Relation.FRIEND:
      return Dignity.FRIEND;
    case Relation.ENEMY:
      return Dignity.ENEMY;
    default:
      return Dignity.NEUTRAL;
  }
}

/** Strong dignities (exalted, moolatrikona, own) used by yoga rules. */
export const isStrong = (d: Dignity): boolean => d === Dignity.EXALTED || d === Dignity.MOOLATRIKONA || d === Dignity.OWN;

/** Combustion orbs (degrees from the Sun); Mercury and Venus have tighter orbs when retrograde. */
export function combustionOrb(graha: Graha, retrograde: boolean): number | null {
  switch (graha) {
    case Graha.MOON:
      return 12;
    case Graha.MARS:
      return 17;
    case Graha.MERCURY:
      return retrograde ? 12 : 14;
    case Graha.JUPITER:
      return 11;
    case Graha.VENUS:
      return retrograde ? 8 : 10;
    case Graha.SATURN:
      return 15;
    default:
      return null;
  }
}

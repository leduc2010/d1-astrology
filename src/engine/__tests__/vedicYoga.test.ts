import { mod } from '../util';
import {
  combustionOrb,
  detectYogas,
  dignityOf,
  Graha,
  GRAHAS,
  houseFrom,
  topYogas,
  vedicChart,
  vedicPoint,
  Yoga,
  yogaScore,
  type GrahaPosition,
  type VedicChart,
} from '../vedic';

/** Sign index (0 = Aries) and degree → sidereal longitude. */
const at = (sign: number, degree = 15): number => sign * 30 + degree;

const ARIES = 0, TAURUS = 1, GEMINI = 2, CANCER = 3, LEO = 4, VIRGO = 5, LIBRA = 6, SCORPIO = 7, SAGITTARIUS = 8,
  CAPRICORN = 9, AQUARIUS = 10, PISCES = 11;

/** Neutral spread used unless a test places a graha itself (forms as few yogas as possible). */
const DEFAULTS: Record<Graha, number> = {
  [Graha.SUN]: at(ARIES, 20),
  [Graha.MOON]: at(LEO, 10),
  [Graha.MARS]: at(GEMINI, 10),
  [Graha.MERCURY]: at(TAURUS, 5),
  [Graha.JUPITER]: at(VIRGO, 10),
  [Graha.VENUS]: at(PISCES, 2),
  [Graha.SATURN]: at(CAPRICORN, 20),
  [Graha.RAHU]: at(LIBRA, 1),
  [Graha.KETU]: 0,
};

/** A hand-placed chart: [lagnaSign] or null, and longitudes for any grahas to move. */
function chart(lagnaSign: number | null, place: Partial<Record<Graha, number>> = {}): VedicChart {
  const lon = { ...DEFAULTS, ...place };
  lon[Graha.KETU] = mod(lon[Graha.RAHU] + 180, 360);
  const sun = lon[Graha.SUN];
  const grahas = new Map<Graha, GrahaPosition>(
    GRAHAS.map((g) => {
      const p = vedicPoint(lon[g]);
      const orb = combustionOrb(g, false);
      const sep = Math.abs(mod(p.longitude - sun + 180, 360) - 180);
      return [
        g,
        {
          ...p,
          graha: g,
          speed: 1,
          retrograde: false,
          combust: orb !== null && sep < orb,
          dignity: dignityOf(g, p.sign, p.degree),
          house: lagnaSign === null ? null : houseFrom(p.sign, lagnaSign),
        },
      ] as const;
    }),
  );
  return { jd: 2451545, ayanamsa: 23.85, lagna: lagnaSign === null ? null : vedicPoint(at(lagnaSign, 10)), grahas };
}

const kinds = (c: VedicChart): Yoga[] => detectYogas(c).map((m) => m.yoga);
const find = (c: VedicChart, y: Yoga) => detectYogas(c).find((m) => m.yoga === y);

describe('Pancha Mahapurusha', () => {
  test('Hamsa: Jupiter exalted in Cancer, in the 1st from a Cancer lagna', () => {
    const m = find(chart(CANCER, { [Graha.JUPITER]: at(CANCER, 5) }), Yoga.HAMSA)!;
    expect(m).toMatchObject({ grahas: [Graha.JUPITER], houses: [1], fromMoon: false, strength: 3 });
  });

  test('counted from the Moon when not in a kendra from the lagna; nothing when weak', () => {
    const m = find(chart(GEMINI, { [Graha.SATURN]: at(LIBRA, 20), [Graha.MOON]: at(CANCER, 10) }), Yoga.SASA)!;
    expect(m).toMatchObject({ fromMoon: true, houses: [4] });
    expect(kinds(chart(ARIES, { [Graha.MARS]: at(CANCER, 10) }))).not.toContain(Yoga.RUCHAKA);
  });
});

describe('Raja yogas', () => {
  test('a yogakaraka (Mars for a Leo lagna: 4th and 9th lord) forms Kendra–Trikona on its own', () => {
    const m = detectYogas(chart(LEO)).find((x) => x.yoga === Yoga.KENDRA_TRIKONA_RAJA && x.grahas.length === 1);
    expect(m).toMatchObject({ grahas: [Graha.MARS], strength: 3 });
  });

  test('kendra and trikona lords joined in one sign', () => {
    // Aries lagna: 10th lord Saturn with 5th lord Sun in Aquarius.
    const c = chart(ARIES, { [Graha.SATURN]: at(AQUARIUS, 10), [Graha.SUN]: at(AQUARIUS, 20) });
    const m = detectYogas(c).find((x) => x.yoga === Yoga.KENDRA_TRIKONA_RAJA && x.grahas.includes(Graha.SATURN));
    expect(m?.grahas).toEqual(expect.arrayContaining([Graha.SATURN, Graha.SUN]));
  });

  test('Neecha Bhanga: debilitated Sun in Libra, its debilitation lord Venus in a kendra', () => {
    const c = chart(ARIES, { [Graha.SUN]: at(LIBRA, 10), [Graha.VENUS]: at(CANCER, 10), [Graha.SATURN]: at(SAGITTARIUS, 10) });
    expect(find(c, Yoga.NEECHA_BHANGA_RAJA)?.grahas).toEqual([Graha.SUN, Graha.VENUS]);
    // No helper in a kendra and no D9 exaltation: no cancellation.
    const none = chart(ARIES, { [Graha.SUN]: at(LIBRA, 1), [Graha.VENUS]: at(GEMINI, 10), [Graha.SATURN]: at(SAGITTARIUS, 10) });
    expect(kinds(none)).not.toContain(Yoga.NEECHA_BHANGA_RAJA);
  });

  test('Vipareeta: the 6th lord in the 8th', () => {
    // Aries lagna: Virgo (6th) lord Mercury in Scorpio (8th).
    expect(find(chart(ARIES, { [Graha.MERCURY]: at(SCORPIO, 10) }), Yoga.VIPAREETA_RAJA)?.grahas).toContain(Graha.MERCURY);
  });
});

describe('Wealth yogas', () => {
  test('Dhana: 2nd lord Venus with 9th lord Jupiter (Aries lagna)', () => {
    const c = chart(ARIES, { [Graha.VENUS]: at(SAGITTARIUS, 5), [Graha.JUPITER]: at(SAGITTARIUS, 15) });
    const m = detectYogas(c).find((x) => x.yoga === Yoga.DHANA && x.grahas.includes(Graha.JUPITER));
    expect(m).toMatchObject({ grahas: [Graha.VENUS, Graha.JUPITER], houses: [2, 9] });
  });

  test('Lakshmi: strong 9th lord in a kendra, sound lagna lord and Venus', () => {
    // Aries lagna: 9th lord Jupiter exalted in Cancer (4th); Mars (lagna lord) in Aries; Venus in Taurus.
    const c = chart(ARIES, {
      [Graha.JUPITER]: at(CANCER, 5),
      [Graha.MARS]: at(ARIES, 10),
      [Graha.VENUS]: at(TAURUS, 10),
      [Graha.SUN]: at(PISCES, 10),
    });
    expect(kinds(c)).toContain(Yoga.LAKSHMI);
    expect(kinds(chart(ARIES, { [Graha.JUPITER]: at(CANCER, 5), [Graha.MARS]: at(CANCER, 20) }))).not.toContain(Yoga.LAKSHMI);
  });
});

describe('Moon yogas', () => {
  test('Gajakesari: Jupiter in the 10th from the Moon', () => {
    expect(find(chart(ARIES, { [Graha.MOON]: at(ARIES, 5), [Graha.JUPITER]: at(CAPRICORN, 10) }), Yoga.GAJAKESARI)?.houses).toEqual([10]);
  });

  test('Sunapha, Anapha, Durudhara and Kemadruma around a Moon in Leo', () => {
    // Defaults keep Mars (Gemini), Mercury (Taurus), Jupiter (Virgo), Venus (Pisces), Saturn (Capricorn).
    const anapha = chart(ARIES, { [Graha.JUPITER]: at(CANCER, 10), [Graha.MARS]: at(GEMINI, 10) });
    expect(kinds(anapha)).toContain(Yoga.ANAPHA);
    const sunapha = chart(ARIES, { [Graha.JUPITER]: at(VIRGO, 10), [Graha.MARS]: at(GEMINI, 10) });
    expect(kinds(sunapha)).toContain(Yoga.SUNAPHA);
    const durudhara = chart(ARIES, { [Graha.JUPITER]: at(VIRGO, 10), [Graha.MARS]: at(CANCER, 10) });
    expect(kinds(durudhara)).toContain(Yoga.DURUDHARA);
    const alone = chart(ARIES, {
      [Graha.MOON]: at(LEO, 10),
      [Graha.MARS]: at(GEMINI, 10),
      [Graha.MERCURY]: at(ARIES, 5),
      [Graha.JUPITER]: at(SAGITTARIUS, 10),
      [Graha.VENUS]: at(ARIES, 15),
      [Graha.SATURN]: at(LIBRA, 10),
    });
    expect(kinds(alone)).toContain(Yoga.KEMADRUMA);
  });
});

describe('Budhaditya and doshas', () => {
  test('Budhaditya needs the Sun and Mercury together but not too close', () => {
    expect(kinds(chart(ARIES, { [Graha.SUN]: at(TAURUS, 5), [Graha.MERCURY]: at(TAURUS, 15) }))).toContain(Yoga.BUDHADITYA);
    expect(kinds(chart(ARIES, { [Graha.SUN]: at(TAURUS, 5), [Graha.MERCURY]: at(TAURUS, 7) }))).not.toContain(Yoga.BUDHADITYA);
  });

  test('Kala Sarpa: all seven on one side of the Rahu–Ketu axis', () => {
    const c = chart(ARIES, {
      [Graha.RAHU]: at(ARIES, 1),
      [Graha.SUN]: at(TAURUS, 10),
      [Graha.MOON]: at(GEMINI, 10),
      [Graha.MARS]: at(CANCER, 10),
      [Graha.MERCURY]: at(TAURUS, 20),
      [Graha.JUPITER]: at(LEO, 10),
      [Graha.VENUS]: at(GEMINI, 20),
      [Graha.SATURN]: at(VIRGO, 10),
    });
    expect(kinds(c)).toContain(Yoga.KALA_SARPA);
    expect(kinds(chart(ARIES))).not.toContain(Yoga.KALA_SARPA);
  });

  test('Manglik: Mars in the 7th; milder in its own sign', () => {
    expect(find(chart(ARIES, { [Graha.MARS]: at(LIBRA, 10) }), Yoga.MANGLIK)).toMatchObject({ houses: [7], strength: 2 });
    expect(find(chart(ARIES, { [Graha.MARS]: at(ARIES, 10) }), Yoga.MANGLIK)).toMatchObject({ houses: [1], strength: 1 });
    expect(kinds(chart(ARIES, { [Graha.MARS]: at(GEMINI, 10) }))).not.toContain(Yoga.MANGLIK);
  });

  test('Pitru: Saturn with the Sun, or Rahu in the 9th', () => {
    expect(kinds(chart(ARIES, { [Graha.SATURN]: at(ARIES, 25) }))).toContain(Yoga.PITRU);
    expect(kinds(chart(ARIES, { [Graha.RAHU]: at(SAGITTARIUS, 10) }))).toContain(Yoga.PITRU);
  });
});

describe('Without a birth time', () => {
  test('lagna-based rules are skipped; Moon-based ones still run', () => {
    const c = chart(null, { [Graha.MOON]: at(ARIES, 5), [Graha.JUPITER]: at(CAPRICORN, 10) });
    const found = kinds(c);
    expect(found).toContain(Yoga.GAJAKESARI);
    for (const y of [Yoga.KENDRA_TRIKONA_RAJA, Yoga.VIPAREETA_RAJA, Yoga.DHANA, Yoga.LAKSHMI]) expect(found).not.toContain(y);
  });
});

describe('Top yogas', () => {
  test('at most three, one per kind, highest score first, the same every time', () => {
    for (const jd of [2448057.5625, 2446373.097222, 2451968.420139, 2441538.673611, 2457380.90625]) {
      const c = vedicChart(jd, { latitude: 21.03, longitude: 105.85 });
      const top = topYogas(c);
      expect(top.length).toBeLessThanOrEqual(3);
      expect(new Set(top.map((m) => m.yoga)).size).toBe(top.length);
      for (let i = 1; i < top.length; i++) expect(yogaScore(top[i - 1]!)).toBeGreaterThanOrEqual(yogaScore(top[i]!));
      expect(topYogas(c)).toEqual(top);
    }
  });

  test('a yoga with the lagna lord outranks the same strength without it', () => {
    const c = chart(LEO, { [Graha.SUN]: at(LEO, 10), [Graha.MERCURY]: at(LEO, 22) });
    const budhaditya = find(c, Yoga.BUDHADITYA)!;
    expect(budhaditya.involvesLagnaLord).toBe(true);
    expect(yogaScore(budhaditya)).toBeGreaterThan(budhaditya.strength);
  });
});

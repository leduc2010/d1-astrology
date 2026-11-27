import { mod } from '../util';
import {
  arudhaSign,
  charaKarakas,
  dashaAt,
  dashaBalanceYears,
  DASHA_YEAR_DAYS,
  Dignity,
  dignityOf,
  Graha,
  grahaOf,
  GRAHAS,
  isVargottama,
  Karaka,
  lahiriAyanamsa,
  NAKSHATRA_INFO,
  nakshatraOf,
  upapadaSign,
  Varga,
  vargaSign,
  vedicChart,
  vimshottari,
  VIMSHOTTARI_TOTAL_YEARS,
} from '../vedic';

/**
 * Reference numbers from Swiss Ephemeris 2.10 (Moshier, SE_SIDM_LAHIRI, mean node, whole-sign
 * houses) for made-up charts. Only the numbers are recorded; no Swiss Ephemeris code or data is
 * bundled. Order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu.
 */
const ref = (key: string, jd: number, lat: number, lon: number, ayanamsa: number, lagna: number, grahas: number[]) => ({
  key,
  jd,
  location: { latitude: lat, longitude: lon },
  ayanamsa,
  lagna,
  grahas,
});

const REFERENCE = [
  ref('hanoi1990', 2448057.5625, 21.0333, 105.85, 23.723719, 102.77296, [59.98441, 315.81846, 346.99938, 41.21709, 82.06742, 24.53592, 270.33023, 285.99377]),
  ref('hcmc1985', 2446373.097222, 10.7769, 106.7009, 23.659301, 74.75934, [197.4517, 81.4476, 160.70649, 219.93143, 285.03572, 178.80129, 214.7599, 15.25699]),
  ref('paris2001', 2451968.420139, 48.8566, 2.3522, 23.873286, 186.17437, [315.51234, 7.18516, 222.79521, 291.81617, 39.15987, 352.25749, 31.24762, 78.74954]),
  ref('delhi1972', 2441538.673611, 28.6139, 77.209, 23.474426, 163.09831, [113.18691, 112.52926, 122.79804, 110.87084, 245.4155, 68.87765, 54.56919, 271.44293]),
  ref('sydney2015', 2457380.90625, -33.8688, 151.2093, 24.080293, 78.47472, [248.1665, 54.41899, 180.2187, 267.01428, 148.80935, 208.79504, 226.22003, 151.93106]),
];

const ORDER = [Graha.SUN, Graha.MOON, Graha.MARS, Graha.MERCURY, Graha.JUPITER, Graha.VENUS, Graha.SATURN, Graha.RAHU];

/** Degrees; the tropical engine's own tolerances (swissEphemerisReference.test.ts) plus the node. */
const TOLERANCE: ReadonlyMap<Graha, number> = new Map([
  [Graha.SUN, 0.01],
  [Graha.MOON, 0.05],
  [Graha.MARS, 0.03],
  [Graha.MERCURY, 0.03],
  [Graha.JUPITER, 0.05],
  [Graha.VENUS, 0.03],
  [Graha.SATURN, 0.04],
  [Graha.RAHU, 0.01],
]);

const separation = (a: number, b: number): number => {
  const d = mod(a - b, 360);
  return d > 180 ? 360 - d : d;
};

describe('Lahiri ayanamsa and mean nodes', () => {
  test('ayanamsa matches Swiss Ephemeris within a second of arc', () => {
    for (const r of REFERENCE) expect(Math.abs(lahiriAyanamsa(r.jd) - r.ayanamsa) * 3600).toBeLessThan(1);
    // 1 Jan 1900 and 1 Jan 2100, 0h UT.
    expect(Math.abs(lahiriAyanamsa(2415020.5) - 22.460531) * 3600).toBeLessThan(1);
    expect(Math.abs(lahiriAyanamsa(2488069.5) - 25.254268) * 3600).toBeLessThan(1);
  });

  test('sidereal grahas, nodes and lagna stay close to Swiss Ephemeris', () => {
    const misses: string[] = [];
    for (const r of REFERENCE) {
      const chart = vedicChart(r.jd, r.location);
      ORDER.forEach((g, i) => {
        const off = separation(grahaOf(chart, g).longitude, r.grahas[i]!);
        if (off > TOLERANCE.get(g)!) misses.push(`${r.key} ${Graha[g]} off by ${off}°`);
      });
      const ketu = separation(grahaOf(chart, Graha.KETU).longitude, mod(r.grahas[7]! + 180, 360));
      if (ketu > TOLERANCE.get(Graha.RAHU)!) misses.push(`${r.key} KETU off by ${ketu}°`);
      const lagnaOff = separation(chart.lagna!.longitude, r.lagna);
      if (lagnaOff > 0.01) misses.push(`${r.key} lagna off by ${lagnaOff}°`);
    }
    expect(misses).toEqual([]);
  });

  test('every graha and the lagna land in the Swiss Ephemeris sign and nakshatra', () => {
    for (const r of REFERENCE) {
      const chart = vedicChart(r.jd, r.location);
      ORDER.forEach((g, i) => {
        const p = grahaOf(chart, g);
        expect([r.key, Graha[g], p.sign, p.nakshatra.nakshatra]).toEqual([
          r.key,
          Graha[g],
          Math.floor(r.grahas[i]! / 30),
          nakshatraOf(r.grahas[i]!).nakshatra,
        ]);
      });
      expect([r.key, chart.lagna!.sign]).toEqual([r.key, Math.floor(r.lagna / 30)]);
    }
  });

  test('without a birth place there is no lagna and no houses', () => {
    const chart = vedicChart(REFERENCE[0]!.jd, null);
    expect(chart.lagna).toBeNull();
    for (const g of GRAHAS) expect(grahaOf(chart, g).house).toBeNull();
  });
});

describe('Nakshatras', () => {
  test('13°20′ mansions with four padas from 0° Aries', () => {
    expect(nakshatraOf(0)).toMatchObject({ nakshatra: 0, pada: 1 });
    expect(nakshatraOf(3.34)).toMatchObject({ nakshatra: 0, pada: 2 });
    expect(nakshatraOf(13.34)).toMatchObject({ nakshatra: 1, pada: 1 });
    // Cancer 18° = 108°: Ashlesha runs from 106°40′.
    expect(nakshatraOf(108)).toMatchObject({ nakshatra: 8, pada: 1 });
    expect(nakshatraOf(359.99)).toMatchObject({ nakshatra: 26, pada: 4 });
    expect(nakshatraOf(13.3)).toMatchObject({ nakshatra: 0 });
    expect(nakshatraOf(13.3).edgeDistance).toBeCloseTo(0.0333, 3);
  });

  test('lords cycle Ketu → Mercury three times; ganas split nine each', () => {
    expect(NAKSHATRA_INFO[0]!.lord).toBe(Graha.KETU);
    expect(NAKSHATRA_INFO[9]!.lord).toBe(Graha.KETU);
    expect(NAKSHATRA_INFO[26]!.lord).toBe(Graha.MERCURY);
    const counts = [0, 0, 0];
    for (const n of NAKSHATRA_INFO) counts[n.gana]!++;
    expect(counts).toEqual([9, 9, 9]);
  });
});

describe('Dignity', () => {
  test('exaltation, debilitation, moolatrikona, own and friendly signs', () => {
    expect(dignityOf(Graha.SUN, 0, 10)).toBe(Dignity.EXALTED);
    expect(dignityOf(Graha.SUN, 6, 10)).toBe(Dignity.DEBILITATED);
    expect(dignityOf(Graha.SUN, 4, 5)).toBe(Dignity.MOOLATRIKONA);
    expect(dignityOf(Graha.SUN, 4, 25)).toBe(Dignity.OWN);
    expect(dignityOf(Graha.MOON, 1, 1)).toBe(Dignity.EXALTED);
    expect(dignityOf(Graha.JUPITER, 0, 1)).toBe(Dignity.FRIEND);
    expect(dignityOf(Graha.SATURN, 4, 1)).toBe(Dignity.ENEMY);
    expect(dignityOf(Graha.MERCURY, 9, 1)).toBe(Dignity.NEUTRAL);
    expect(dignityOf(Graha.RAHU, 1, 1)).toBe(Dignity.EXALTED);
    expect(dignityOf(Graha.KETU, 0, 1)).toBe(Dignity.NEUTRAL);
  });
});

describe('Divisional charts', () => {
  test('D9 starts movable signs from themselves, fixed from the 9th, dual from the 5th', () => {
    expect(vargaSign(1, Varga.D9)).toBe(0); // Aries 1° → Aries
    expect(vargaSign(30 + 1, Varga.D9)).toBe(9); // Taurus 1° → Capricorn
    expect(vargaSign(60 + 1, Varga.D9)).toBe(6); // Gemini 1° → Libra
    expect(vargaSign(29.9, Varga.D9)).toBe(8); // Aries last navamsa → Sagittarius
  });

  test('D10, D7, D24 and D60 follow the odd/even sign rules', () => {
    expect(vargaSign(1, Varga.D10)).toBe(0); // Aries 1° → Aries
    expect(vargaSign(30 + 1, Varga.D10)).toBe(9); // Taurus 1° → 9th from Taurus = Capricorn
    expect(vargaSign(30 + 29.9, Varga.D10)).toBe(6); // Taurus last part → Libra
    expect(vargaSign(1, Varga.D7)).toBe(0);
    expect(vargaSign(30 + 1, Varga.D7)).toBe(7); // Taurus → 7th from it = Scorpio
    expect(vargaSign(1, Varga.D24)).toBe(4); // odd sign → from Leo
    expect(vargaSign(30 + 1, Varga.D24)).toBe(3); // even sign → from Cancer
    expect(vargaSign(15.2, Varga.D60)).toBe(6); // part 30 of Aries → Libra
    expect(vargaSign(200, Varga.D1)).toBe(6);
  });

  test('vargottama is the same sign in D1 and D9', () => {
    const chart = vedicChart(REFERENCE[0]!.jd, REFERENCE[0]!.location);
    for (const g of GRAHAS) {
      const p = grahaOf(chart, g);
      expect(isVargottama(chart, g)).toBe(vargaSign(p.longitude, Varga.D9) === p.sign);
    }
  });
});

describe('Chara karakas and upapada', () => {
  test('karakas rank the seven grahas by degree inside their sign (Hanoi 1990)', () => {
    const chart = vedicChart(REFERENCE[0]!.jd, REFERENCE[0]!.location);
    const k = charaKarakas(chart);
    // Sun 29.98°, Venus 24.54°, Jupiter 22.07°, Mars 17.00°, Moon 15.82°, Mercury 11.22°, Saturn 0.33°.
    expect(k.get(Karaka.ATMA)).toBe(Graha.SUN);
    expect(k.get(Karaka.AMATYA)).toBe(Graha.VENUS);
    expect(k.get(Karaka.BHRATRI)).toBe(Graha.JUPITER);
    expect(k.get(Karaka.MATRI)).toBe(Graha.MARS);
    expect(k.get(Karaka.PUTRA)).toBe(Graha.MOON);
    expect(k.get(Karaka.GNATI)).toBe(Graha.MERCURY);
    expect(k.get(Karaka.DARA)).toBe(Graha.SATURN);
  });

  test('upapada: 12th from a Cancer lagna is Gemini, its lord Mercury sits in Taurus → Aries', () => {
    const chart = vedicChart(REFERENCE[0]!.jd, REFERENCE[0]!.location);
    expect(chart.lagna!.sign).toBe(3);
    expect(upapadaSign(chart)).toBe(0);
    expect(upapadaSign(vedicChart(REFERENCE[0]!.jd, null))).toBeNull();
  });

  test('an arudha landing in the house or its 7th moves to the 10th from there', () => {
    const chart = vedicChart(REFERENCE[0]!.jd, REFERENCE[0]!.location);
    // Taurus (1): lord Venus in Aries (0) → count 12 → arudha Pisces (11): no exception.
    expect(arudhaSign(chart, 1)).toBe(11);
    // Aries (0): lord Mars in Pisces (11) → count 12 → Aquarius (10).
    expect(arudhaSign(chart, 0)).toBe(10);
    // Leo (4): lord Sun in Taurus (1) → count 10 → Aquarius (10) = 7th from Leo → 10th from it = Scorpio (7).
    expect(arudhaSign(chart, 4)).toBe(7);
  });
});

describe('Vimshottari dasha', () => {
  const birth = REFERENCE[0]!.jd;
  const moon = REFERENCE[0]!.grahas[1]!; // 315.818°: Shatabhisha (Rahu), 68.6 % traversed

  test('starts from the lord of the Moon nakshatra with the right balance', () => {
    const dashas = vimshottari(moon, birth);
    expect(dashas[0]!.lord).toBe(Graha.RAHU);
    expect(dashaBalanceYears(moon)).toBeCloseTo((1 - (moon - 306.6666667) / 13.3333333) * 18, 6);
    expect((dashas[0]!.endJd - birth) / DASHA_YEAR_DAYS).toBeCloseTo(dashaBalanceYears(moon), 6);
    expect(dashas.map((d) => Graha[d.lord])).toEqual([
      'RAHU', 'JUPITER', 'SATURN', 'MERCURY', 'KETU', 'VENUS', 'SUN', 'MOON', 'MARS',
    ]);
  });

  test('periods are contiguous, sum to 120 years, and antardashas fill each mahadasha', () => {
    const dashas = vimshottari(moon, birth);
    expect((dashas[8]!.endJd - dashas[0]!.startJd) / DASHA_YEAR_DAYS).toBeCloseTo(VIMSHOTTARI_TOTAL_YEARS, 6);
    for (let i = 1; i < dashas.length; i++) expect(dashas[i]!.startJd).toBeCloseTo(dashas[i - 1]!.endJd, 6);
    for (const md of dashas) {
      expect(md.antardashas[0]!.lord).toBe(md.lord);
      expect(md.antardashas[0]!.startJd).toBeCloseTo(md.startJd, 6);
      expect(md.antardashas[8]!.endJd).toBeCloseTo(md.endJd, 6);
    }
  });

  test('a Moon at 0° Aries begins a full Ketu period at birth; dashaAt finds the running pair', () => {
    const dashas = vimshottari(0, 2451545);
    expect(dashas[0]!.lord).toBe(Graha.KETU);
    expect(dashas[0]!.startJd).toBeCloseTo(2451545, 6);
    expect(dashaBalanceYears(0)).toBeCloseTo(7, 6);
    const at = dashaAt(dashas, 2451545 + 8 * DASHA_YEAR_DAYS)!;
    expect(at.mahadasha.lord).toBe(Graha.VENUS);
    expect(at.antardasha.lord).toBe(Graha.VENUS);
    expect(dashaAt(dashas, 2451545 - 1)).toBeNull();
  });
});

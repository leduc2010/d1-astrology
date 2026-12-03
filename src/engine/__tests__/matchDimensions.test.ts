import {
  AspectKind,
  ashtakoot,
  BranchBond,
  BranchLink,
  coupleElements,
  crossAspectStrength,
  Dimension,
  DimensionLevel,
  Element,
  ElementBond,
  HouseMansion,
  Koota,
  levelOf,
  ManglikMatch,
  matchDimensions,
  matchSignals,
  MatchSystem,
  Planet,
  type MatchInputs,
  type Signal,
} from '../index';

/** A plain couple: no aspects, no birth times, an excellent Ashtakoot (34/36), Phục Vị mansion. */
const base = (over: Partial<MatchInputs> = {}): MatchInputs => ({
  aspects: [],
  overlaysFirstInSecond: [],
  overlaysSecondInFirst: [],
  bazi: {
    dayMasters: { combines: false, elements: ElementBond.SAME },
    spousePalaces: [],
    crossLinks: [],
    firstIsSecondsSpouseStar: false,
    secondIsFirstsSpouseStar: false,
    firstFeedsSecond: false,
    secondFeedsFirst: false,
    luck: null,
  },
  ziwei: null,
  ashtakoot: ashtakoot(5, 18),
  manglik: ManglikMatch.NEITHER,
  folk: {
    yearStems: { combines: false, elements: ElementBond.SAME },
    yearBranches: BranchBond.NEUTRAL,
    naYin: { sameSound: false, elements: ElementBond.SAME },
    mansion: HouseMansion.FU_WEI,
  },
  weddingYears: null,
  romantic: true,
  ...over,
});

/** Base pair's Vedic emotion: Gana 5/6 centred (2/3) plus no Bhakoot dosha (0.8). */
const VEDIC_EMOTION = (5 / 6) * 2 - 1 + 0.8;

const find = (signals: readonly Signal[], system: MatchSystem, dimension: Dimension, kind: string) =>
  signals.filter((s) => s.system === system && s.dimension === dimension && s.reason.kind === kind);

const reading = (i: MatchInputs, d: Dimension) => matchDimensions(i).dimensions.find((r) => r.dimension === d)!;

describe('match signals', () => {
  test('a clash of the spouse palaces weighs on commitment in BaZi', () => {
    const i = base({ bazi: { ...base().bazi, spousePalaces: [BranchLink.CLASH] } });
    const [s] = find(matchSignals(i), MatchSystem.BAZI, Dimension.COMMITMENT, 'spousePalaces');
    expect(s!.value).toBeCloseTo(-1.5);
  });

  test('an uncancelled Nadi dosha weighs heavily on commitment in Vedic', () => {
    const i = base({ ashtakoot: ashtakoot(5, 6) });
    const nadi = find(matchSignals(i), MatchSystem.VEDIC, Dimension.COMMITMENT, 'koota').find(
      (s) => s.reason.kind === 'koota' && s.reason.koota === Koota.NADI,
    );
    expect(nadi!.value).toBeCloseTo(-1.5);
  });

  test('Tuyệt Mệnh is the strongest folk care', () => {
    const i = base({ folk: { ...base().folk, mansion: HouseMansion.JUE_MING } });
    const [s] = find(matchSignals(i), MatchSystem.FOLK, Dimension.COMMITMENT, 'mansion');
    expect(s!.value).toBeCloseTo(-1.5);
    expect(matchDimensions(i).cares.map((c) => c.reason.kind)).toContain('mansion');
  });

  test('Western: Moon trine Venus feeds emotion; Saturn square Sun binds, weighing less against', () => {
    const moonVenus = { first: Planet.MOON, second: Planet.VENUS, kind: AspectKind.TRINE, orb: 0 };
    const saturnSun = { first: Planet.SATURN, second: Planet.SUN, kind: AspectKind.SQUARE, orb: 0 };
    const signals = matchSignals(base({ aspects: [moonVenus, saturnSun] }));
    const [emotion] = find(signals, MatchSystem.WESTERN, Dimension.EMOTION, 'aspect');
    const [commitment] = find(signals, MatchSystem.WESTERN, Dimension.COMMITMENT, 'aspect');
    expect(emotion!.value).toBeCloseTo(crossAspectStrength(moonVenus) * 1.5);
    expect(commitment!.value).toBeCloseTo(-crossAspectStrength(saturnSun) * 1.5 * 0.5);
  });

  test('only personal planets in houses 5, 7 and 8 count as overlays', () => {
    const signals = matchSignals(
      base({
        overlaysFirstInSecond: [
          { planet: Planet.VENUS, house: 7 },
          { planet: Planet.MARS, house: 8 },
          { planet: Planet.SATURN, house: 7 },
          { planet: Planet.SUN, house: 2 },
        ],
      }),
    );
    expect(find(signals, MatchSystem.WESTERN, Dimension.COMMITMENT, 'overlay')).toHaveLength(1);
    expect(find(signals, MatchSystem.WESTERN, Dimension.PASSION, 'overlay')).toHaveLength(1);
  });

  test('friends and colleagues lose spouse stars and wedding years', () => {
    const over: Partial<MatchInputs> = {
      bazi: { ...base().bazi, firstIsSecondsSpouseStar: true, secondIsFirstsSpouseStar: true },
      weddingYears: { clear: 2, of: 3 },
    };
    const kinds = (romantic: boolean) => matchSignals(base({ ...over, romantic })).map((s) => s.reason.kind);
    expect(kinds(true)).toEqual(expect.arrayContaining(['spouseStar', 'weddingYears']));
    expect(kinds(false)).not.toContain('spouseStar');
    expect(kinds(false)).not.toContain('weddingYears');
  });

  test('without both birth times Tử Vi says nothing; with them it speaks', () => {
    expect(matchSignals(base()).some((s) => s.system === MatchSystem.ZIWEI)).toBe(false);
    for (const r of matchDimensions(base()).dimensions) expect(r.available).toBeLessThanOrEqual(4);
    const ziwei = {
      firstSpouseInSecondLife: [],
      secondSpouseInFirstLife: [],
      sharedLifeStars: [],
      lifeElements: ElementBond.GENERATES,
      bureaus: ElementBond.CONTROLS,
    };
    const signals = matchSignals(base({ ziwei }));
    expect(find(signals, MatchSystem.ZIWEI, Dimension.EMOTION, 'lifeElements')[0]!.value).toBeCloseTo(0.7);
    expect(find(signals, MatchSystem.ZIWEI, Dimension.GROWTH, 'bureaus')[0]!.value).toBeCloseTo(-0.6);
  });
});

describe('dimensions', () => {
  test('levels by score', () => {
    expect(levelOf(1)).toBe(DimensionLevel.VERY_GOOD);
    expect(levelOf(0.8)).toBe(DimensionLevel.VERY_GOOD);
    expect(levelOf(0.5)).toBe(DimensionLevel.GOOD);
    expect(levelOf(0.2)).toBe(DimensionLevel.GOOD);
    expect(levelOf(0)).toBe(DimensionLevel.NURTURE);
    expect(levelOf(-0.39)).toBe(DimensionLevel.NURTURE);
    expect(levelOf(-0.4)).toBe(DimensionLevel.CHALLENGING);
  });

  test('emotion: Vedic and folk both lean positive, so two of two agree', () => {
    // Vedic: Gana 5/6 (+2/3) and no Bhakoot dosha (+0.8); folk: same Nạp âm element (+0.32).
    const r = reading(base(), Dimension.EMOTION);
    expect(r.available).toBe(2);
    expect(r.agreeing).toBe(2);
    expect(r.score).toBeCloseTo((VEDIC_EMOTION + 0.32) / 2);
    expect(r.level).toBe(DimensionLevel.VERY_GOOD);
  });

  test('communication: three systems speak, only Vedic leans positive', () => {
    const r = reading(base(), Dimension.COMMUNICATION);
    expect(r.available).toBe(3);
    expect(r.agreeing).toBe(1);
  });

  test('a system cannot outweigh the others: its net is held within ±2', () => {
    const strong = { first: Planet.MOON, second: Planet.MOON, kind: AspectKind.CONJUNCTION, orb: 0 };
    const r = reading(base({ aspects: [strong, strong, strong, strong] }), Dimension.EMOTION);
    // Western 2 (clamped from 6), Vedic, folk 0.32.
    expect(r.score).toBeCloseTo((2 + VEDIC_EMOTION + 0.32) / 3);
  });

  test('signals inside a dimension come strongest first', () => {
    for (const r of matchDimensions(base({ ashtakoot: ashtakoot(5, 6) })).dimensions) {
      for (let k = 1; k < r.signals.length; k++) {
        expect(Math.abs(r.signals[k - 1]!.value)).toBeGreaterThanOrEqual(Math.abs(r.signals[k]!.value));
      }
    }
  });

  test('strengths take one per system first, then the next strongest; at most three', () => {
    const m = matchDimensions(base());
    expect(m.strengths).toHaveLength(3);
    // Vedic has many full kootas, but folk (Phục Vị, +0.6) gets the second place.
    expect(m.strengths.map((s) => s.system)).toEqual([MatchSystem.VEDIC, MatchSystem.FOLK, MatchSystem.VEDIC]);
    expect(m.cares).toEqual([]);
  });

  test('cares hold only real tensions, weakest first', () => {
    const m = matchDimensions(
      base({
        ashtakoot: ashtakoot(5, 6),
        manglik: ManglikMatch.ONE,
        bazi: { ...base().bazi, spousePalaces: [BranchLink.CLASH] },
        folk: { ...base().folk, mansion: HouseMansion.JUE_MING },
      }),
    );
    expect(m.cares.length).toBeLessThanOrEqual(3);
    for (const c of m.cares) expect(c.value).toBeLessThanOrEqual(-0.5);
    expect(new Set(m.cares.map((c) => c.system)).size).toBe(m.cares.length);
    expect(reading(base({ folk: { ...base().folk, mansion: HouseMansion.JUE_MING } }), Dimension.COMMITMENT).level).not.toBe(
      DimensionLevel.CHALLENGING,
    );
  });
});

test('couple elements come in a stable order', () => {
  expect(coupleElements(Element.WATER, Element.WOOD)).toEqual([Element.WOOD, Element.WATER]);
  expect(coupleElements(Element.WOOD, Element.WATER)).toEqual([Element.WOOD, Element.WATER]);
});

import {
  ashtakoot,
  baziBond,
  BranchLink,
  branchLinks,
  compositeCore,
  crossAspects,
  crossAspectStrength,
  Element,
  hoangOcStation,
  HoangOcStation,
  houseOverlays,
  isClearWeddingYear,
  isKimLau,
  isTamTai,
  Koota,
  MatchDosha,
  manglikMatch,
  ManglikMatch,
  mainStarsIn,
  branchOfRole,
  midpoint,
  natalChart,
  nominalAge,
  PalaceRole,
  stemBranch,
  weddingYears,
  ziWeiBond,
  ziWeiChart,
  ziWeiInput,
  type BaziMatchSide,
} from '../index';

const points = (r: ReturnType<typeof ashtakoot>, k: Koota) => r.kootas.find((x) => x.koota === k)!.points;

describe('Ashtakoot', () => {
  test('Ashwini groom and Bharani bride, both Moons in Aries: 33 of 36 (Deva groom, Manushya bride: Gana 5)', () => {
    const r = ashtakoot(5, 18);
    expect(r.kootas.map((k) => k.points)).toEqual([1, 2, 3, 2, 5, 5, 7, 8]);
    expect(r.total).toBe(33);
    expect(r.doshas).toEqual([]);
  });

  test('the same nakshatra in the same sign gives an uncancelled Nadi dosha', () => {
    const r = ashtakoot(5, 6);
    expect(points(r, Koota.NADI)).toBe(0);
    expect(points(r, Koota.YONI)).toBe(4);
    expect(r.doshas).toEqual([{ dosha: MatchDosha.NADI, cancelled: false }]);
    expect(r.total).toBe(28);
  });

  test('Krittika in Aries and in Taurus: Nadi dosha cancelled, Bhakoot 2/12 not (Mars and Venus are not friends)', () => {
    const r = ashtakoot(28, 32);
    expect(r.doshas).toContainEqual({ dosha: MatchDosha.NADI, cancelled: true });
    expect(r.doshas).toContainEqual({ dosha: MatchDosha.BHAKOOT, cancelled: false });
    expect(points(r, Koota.BHAKOOT)).toBe(0);
  });

  test('Rakshasa groom with a Manushya bride is a Gana dosha; Horse and Buffalo yonis are sworn enemies', () => {
    // Krittika (Rakshasa, Sheep) groom, Bharani (Manushya, Elephant) bride.
    expect(ashtakoot(28, 18).doshas.map((d) => d.dosha)).toContain(MatchDosha.GANA);
    // Ashwini (Horse) and Hasta (Buffalo).
    expect(points(ashtakoot(5, 165), Koota.YONI)).toBe(0);
  });

  // P13.6 cross-check against the Saravali / Maitreya tables (PyJHora agrees); groom, bride longitudes.
  test.each([
    ['2/12', 45, 5, [0, 2, 1.5, 3, 3, 6, 0, 8]],
    ['5/9, Rakshasa groom', 125, 5, [1, 0.5, 3, 2, 5, 0, 0, 8]],
    ['6/8, Horse–Buffalo', 165, 5, [0, 0, 1.5, 0, 0.5, 6, 0, 0]],
    ['Cow–Tiger', 155, 183, [1, 2, 1.5, 0, 5, 0, 0, 8]],
    ['Dog–Deer, Sagittarius first half is human', 245, 220, [0, 1, 1.5, 0, 5, 0, 0, 8]],
    ['Serpent–Mongoose, Capricorn first half is quadruped', 45, 275, [1, 2, 3, 0, 5, 6, 0, 0]],
    ['Monkey–Goat, Capricorn second half is water', 285, 27.5, [0, 0, 3, 0, 0.5, 1, 7, 0]],
    ['same nakshatra, other sign', 27.5, 35, [1, 2, 3, 4, 3, 6, 0, 0]],
    ['Mercury–Moon lords', 75, 100, [0, 1, 1.5, 1, 1, 6, 0, 8]],
    ['Astrotalk worked example', 175, 285, [1, 1, 3, 1, 4, 0, 0, 8]],
  ])('%s', (_name, groom, bride, expected) => {
    expect(ashtakoot(groom, bride).kootas.map((k) => k.points)).toEqual(expected);
  });

  test('every koota stays within its maximum', () => {
    for (let g = 0; g < 360; g += 7.3) {
      for (let b = 0; b < 360; b += 11.9) {
        for (const k of ashtakoot(g, b).kootas) {
          expect(k.points).toBeGreaterThanOrEqual(0);
          expect(k.points).toBeLessThanOrEqual(k.max);
        }
      }
    }
  });

  test('Manglik: both or neither is matched, one alone asks for care', () => {
    expect(manglikMatch(true, true)).toBe(ManglikMatch.BOTH);
    expect(manglikMatch(false, false)).toBe(ManglikMatch.NEITHER);
    expect(manglikMatch(true, false)).toBe(ManglikMatch.ONE);
  });
});

describe('Branch links', () => {
  test('harmony, trine, clash, harm, punishment and destruction', () => {
    expect(branchLinks(0, 1)).toEqual([BranchLink.SIX_HARMONY]); // Tý–Sửu
    expect(branchLinks(0, 4)).toEqual([BranchLink.TRINE]); // Tý–Thìn
    expect(branchLinks(0, 6)).toEqual([BranchLink.CLASH]); // Tý–Ngọ
    expect(branchLinks(0, 7)).toEqual([BranchLink.HARM]); // Tý–Mùi
    expect(branchLinks(2, 5)).toEqual([BranchLink.HARM, BranchLink.PUNISHMENT]); // Dần–Tỵ
    expect(branchLinks(0, 3)).toEqual([BranchLink.PUNISHMENT]); // Tý–Mão
    expect(branchLinks(4, 4)).toEqual([BranchLink.PUNISHMENT]); // Thìn–Thìn
    expect(branchLinks(0, 9)).toEqual([BranchLink.DESTRUCTION]); // Tý–Dậu
    expect(branchLinks(2, 2)).toEqual([]); // Dần–Dần
  });
});

describe('BaZi bond', () => {
  const side = (over: Partial<BaziMatchSide>): BaziMatchSide => ({
    year: stemBranch(0, 0),
    month: stemBranch(2, 2),
    day: stemBranch(0, 0),
    hour: null,
    male: true,
    useful: Element.FIRE,
    balance: new Map([[Element.FIRE, 0]]),
    luck: null,
    ...over,
  });

  test('a Giáp man and a Mậu woman are each other\'s spouse star; a clash of day branches is the spouse palaces', () => {
    const man = side({ day: stemBranch(0, 0), male: true }); // Giáp Tý
    const woman = side({ day: stemBranch(4, 6), male: false }); // Mậu Ngọ
    const bond = baziBond(man, woman);
    expect(bond.firstIsSecondsSpouseStar).toBe(true);
    expect(bond.secondIsFirstsSpouseStar).toBe(true);
    expect(bond.spousePalaces).toEqual([BranchLink.CLASH]);
    expect(bond.crossLinks.some((l) => l.links.includes(BranchLink.CLASH))).toBe(true);
    expect(bond.luck).toBeNull();
  });

  test('one chart rich in the other\'s useful element feeds it; luck pillars are compared', () => {
    const a = side({ useful: Element.WATER, balance: new Map([[Element.FIRE, 3]]), luck: stemBranch(0, 0) });
    const b = side({ useful: Element.FIRE, balance: new Map([[Element.WATER, 1]]), luck: stemBranch(1, 1) });
    const bond = baziBond(a, b);
    expect(bond.firstFeedsSecond).toBe(true);
    expect(bond.secondFeedsFirst).toBe(false);
    expect(bond.luck).toEqual([BranchLink.SIX_HARMONY]);
  });
});

describe('Tử Vi bond', () => {
  test('truyền tinh lists main stars of one Spouse palace that sit in the other Life palace', () => {
    const a = ziWeiChart(ziWeiInput(0, 3, 12, 4, true));
    const b = ziWeiChart(ziWeiInput(5, 8, 25, 9, false));
    const bond = ziWeiBond(a, stemBranch(0, 0), b, stemBranch(5, 7));
    const aSpouse = mainStarsIn(a, branchOfRole(a, PalaceRole.SPOUSE));
    const bLife = mainStarsIn(b, branchOfRole(b, PalaceRole.LIFE));
    expect([...bond.firstSpouseInSecondLife]).toEqual(aSpouse.filter((s) => bLife.includes(s)));
    // A chart read against itself shares every Life star.
    const self = ziWeiBond(a, stemBranch(0, 0), a, stemBranch(0, 0));
    expect([...self.sharedLifeStars]).toEqual(mainStarsIn(a, branchOfRole(a, PalaceRole.LIFE)));
  });
});

describe('Wedding years', () => {
  test('Kim Lâu, Tam Tai and Hoang Ốc', () => {
    expect(nominalAge(2000, 2026)).toBe(27);
    expect(isKimLau(19)).toBe(true); // 19 mod 9 = 1
    expect(isKimLau(20)).toBe(false);
    expect(isTamTai(2020, 2022)).toBe(true); // Tý-born, Dần year
    expect(isTamTai(2020, 2025)).toBe(false);
    expect(hoangOcStation(21)).toBe(HoangOcStation.TAM_DIA_SAT);
    expect(hoangOcStation(30)).toBe(HoangOcStation.TAM_DIA_SAT);
    expect(hoangOcStation(14)).toBe(HoangOcStation.NGU_THO_TU);
  });

  test('three years from now, each with the bride, groom and both checks', () => {
    const years = weddingYears({ lunarBirthYear: 1998, male: true }, { lunarBirthYear: 2000, male: false }, 2026);
    expect(years.map((y) => y.year)).toEqual([2026, 2027, 2028]);
    // Bride 2000: nominal age 27 in 2026 (27 mod 9 = 0, not Kim Lâu), 28 in 2027 (1: Kim Lâu).
    expect(years[0]!.kimLau).toBe(false);
    expect(years[1]!.kimLau).toBe(true);
    expect(isClearWeddingYear(years[1]!)).toBe(false);
    const sameGender = weddingYears({ lunarBirthYear: 1998, male: true }, { lunarBirthYear: 2000, male: true }, 2026);
    expect(sameGender[0]!.kimLau).toBeNull();
  });
});

describe('Synastry extras', () => {
  const a = natalChart(2448057.5625, { latitude: 21.03, longitude: 105.85 });
  const b = natalChart(2451968.42, { latitude: 10.78, longitude: 106.7 });

  test('midpoints take the shorter arc', () => {
    expect(midpoint(350, 10)).toBeCloseTo(0);
    expect(midpoint(10, 350)).toBeCloseTo(0);
    expect(midpoint(0, 90)).toBeCloseTo(45);
  });

  test('cross aspects come strongest first; overlays need the other birth time', () => {
    const list = crossAspects(a, b);
    for (let i = 1; i < list.length; i++) expect(crossAspectStrength(list[i - 1]!)).toBeGreaterThanOrEqual(crossAspectStrength(list[i]!));
    expect(houseOverlays(a, b)).toHaveLength(7);
    expect(houseOverlays(a, natalChart(2451968.42, null))).toEqual([]);
    expect(compositeCore(a, b).sun.sign).toBeGreaterThanOrEqual(0);
  });
});

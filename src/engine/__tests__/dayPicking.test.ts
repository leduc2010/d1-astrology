import { almanacDay, DayOfficer, Mansion, type DayAlmanac } from '../almanac/almanac';
import {
  DAY_PURPOSES,
  DayLevel,
  DayPurpose,
  dayScore,
  DayTaboo,
  dayTaboos,
  goodHours,
  judgeDay,
  MAX_PICK_DAYS,
  pickDays,
} from '../almanac/dayPicking';
import { Branch, branchClash } from '../ganzhi/ganzhi';
import { BranchLink } from '../match/baziBond';
import { lunarDate, VIETNAM_OFFSET } from '../lunar/lunarCalendar';
import { civilDate, type CivilDate } from '../time/civilDate';
import { dayNumber, toCivil } from '../time/julianDay';

/** Made-up people: year branches only. */
const TY = Branch.ZI;
const DAU = Branch.YOU;
const TI = Branch.SI;
const FROM = civilDate(2027, 1, 1);

const day = (d: CivilDate): DayAlmanac => almanacDay(d, VIETNAM_OFFSET);
const days = (from: CivilDate, count: number): DayAlmanac[] =>
  Array.from({ length: count }, (_, i) => day(toCivil(dayNumber(from) + i)));
/** Đinh Mùi from Tết (6 Feb 2027) to the next Tết: every lunar month, none leap. */
const YEAR = days(civilDate(2027, 2, 6), 384).filter((d) => d.lunar.year === 2027);
const first = (pred: (d: DayAlmanac) => boolean, span: readonly DayAlmanac[] = days(FROM, 120)): DayAlmanac => {
  const found = span.find(pred);
  if (!found) throw new Error('no such day in the span');
  return found;
};

// Independent literal tables, in Vietnamese order (Tý = 0 … Hợi = 11).
const TAM_NUONG = [3, 7, 13, 18, 22, 27];
const NGUYET_KY = [5, 14, 23];
const DUONG_CONG = ['1/13', '2/11', '3/9', '4/7', '5/5', '6/3', '7/1', '7/29', '8/27', '9/25', '10/23', '11/21', '12/19'];
// Thọ Tử, months 1 … 12: Tuất Thìn Hợi Tỵ Tý Ngọ Sửu Mùi Dần Thân Mão Dậu.
const THO_TU = [10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9];
// Không Phòng by season: Thìn Tỵ Tý / Tuất Hợi Mùi / Mão Dần Ngọ / Dậu Thân Sửu.
const KHONG_PHONG = [[4, 5, 0], [10, 11, 7], [3, 2, 6], [9, 8, 1]];

describe('general taboo days, checked over a whole lunar year', () => {
  test('the year covers all twelve months', () => {
    expect(new Set(YEAR.map((d) => d.lunar.month)).size).toBe(12);
  });

  test('every day of the year matches the literal tables, for an opening and for a wedding', () => {
    const sorted = (s: Iterable<DayTaboo>) => [...s].sort((a, b) => a - b);
    const mismatches: string[] = [];
    for (const d of YEAR) {
      const { month, day: lunarDay } = d.lunar;
      const branch = d.dayPillar.branch;
      const expected = new Set<DayTaboo>();
      if (TAM_NUONG.includes(lunarDay)) expected.add(DayTaboo.TAM_NUONG);
      if (NGUYET_KY.includes(lunarDay)) expected.add(DayTaboo.NGUYET_KY);
      if (DUONG_CONG.includes(`${month}/${lunarDay}`)) expected.add(DayTaboo.DUONG_CONG);
      if (THO_TU[month - 1] === branch) expected.add(DayTaboo.THO_TU);
      const opening = sorted(expected);
      if (KHONG_PHONG[Math.floor((month - 1) / 3)]!.includes(branch)) expected.add(DayTaboo.KHONG_PHONG);
      const wedding = sorted(expected);
      const got = [sorted(dayTaboos(d, DayPurpose.OPENING)), sorted(dayTaboos(d, DayPurpose.WEDDING))];
      if (JSON.stringify(got) !== JSON.stringify([opening, wedding])) mismatches.push(`${month}/${lunarDay}`);
    }
    expect(mismatches).toEqual([]);
    // Every rule fired somewhere in the year.
    const all = new Set(YEAR.flatMap((d) => dayTaboos(d, DayPurpose.WEDDING)));
    expect(all.size).toBe(5);
  });

  test('Dương Công on 13 January of Đinh Mùi (18 Feb 2027), not the 12th', () => {
    const d = day(civilDate(2027, 2, 18));
    expect(d.lunar).toEqual(lunarDate(2027, 1, 13));
    expect(dayTaboos(d, DayPurpose.CONTRACT)).toEqual(expect.arrayContaining([DayTaboo.DUONG_CONG, DayTaboo.TAM_NUONG]));
    expect(dayTaboos(day(civilDate(2027, 2, 17)), DayPurpose.CONTRACT)).not.toContain(DayTaboo.DUONG_CONG);
  });

  test('a leap month counts as its month number: 5/5 of leap month 5 in 2028', () => {
    const leap = first((d) => d.lunar.isLeapMonth && d.lunar.month === 5 && d.lunar.day === 5, days(civilDate(2028, 6, 1), 90));
    expect(dayTaboos(leap, DayPurpose.JOURNEY)).toEqual(expect.arrayContaining([DayTaboo.DUONG_CONG, DayTaboo.NGUYET_KY]));
  });
});

describe('reading one day', () => {
  test('golden: 19 Jan 2027 for a wedding, Dậu person', () => {
    // Lunar 12/12, a Tuất day, officer Thu, mansion Thất, Hoàng đạo; Dậu meets Tuất in harm.
    const j = judgeDay(day(civilDate(2027, 1, 19)), DayPurpose.WEDDING, [DAU]);
    expect(j.day.officer).toBe(DayOfficer.RECEIVE);
    expect(j.day.mansion).toBe(Mansion.ENCAMPMENT);
    expect(j.blocks).toEqual([]);
    expect(j.signals).toEqual([
      { kind: 'spirit', auspicious: true, value: 1 },
      { kind: 'mansion', mansion: Mansion.ENCAMPMENT, specific: true, value: 2 },
      { kind: 'age', person: 0, link: BranchLink.HARM, value: -1 },
    ]);
    expect(j.level).toBe(DayLevel.GOOD);
    // Hoàng đạo hours of a Tuất day, less Thìn (clashes with the day) and Mão (with Dậu).
    expect(j.hours).toEqual([Branch.YIN, Branch.SI, Branch.SHEN, Branch.YOU, Branch.HAI]);
  });

  test('golden: a Hắc đạo day is at most Usable (20 Feb 2027, score 3)', () => {
    const j = judgeDay(day(civilDate(2027, 2, 20)), DayPurpose.WEDDING, [DAU]);
    expect(j.day.isAuspiciousDay).toBe(false);
    expect(dayScore(j.signals)).toBe(3);
    expect(j.level).toBe(DayLevel.USABLE);
  });

  test('a Phá day is ruled out for a wedding but not for a journey (disputed there)', () => {
    const pha = first((d) => d.officer === DayOfficer.DESTRUCTION);
    expect(judgeDay(pha, DayPurpose.WEDDING, [DAU]).blocks).toContainEqual({ kind: 'officer', officer: DayOfficer.DESTRUCTION });
    expect(judgeDay(pha, DayPurpose.JOURNEY, [DAU]).blocks.some((b) => b.kind === 'officer')).toBe(false);
  });

  test('a Thành day speaks for every purpose but moving in (disputed)', () => {
    const thanh = first((d) => d.officer === DayOfficer.SUCCESS);
    for (const purpose of DAY_PURPOSES) {
      const officer = judgeDay(thanh, purpose, [DAU]).signals.find((s) => s.kind === 'officer');
      expect(officer?.value).toBe(purpose === DayPurpose.MOVE_IN ? undefined : 2);
    }
  });

  test("a day that clashes with a person's year is ruled out; at a wedding either person counts", () => {
    const ngo = first((d) => d.dayPillar.branch === Branch.WU);
    expect(judgeDay(ngo, DayPurpose.OPENING, [TY]).blocks).toContainEqual({ kind: 'clash', person: 0 });
    expect(judgeDay(ngo, DayPurpose.WEDDING, [DAU, TY]).blocks).toContainEqual({ kind: 'clash', person: 1 });
    expect(judgeDay(ngo, DayPurpose.OPENING, [DAU]).blocks.some((b) => b.kind === 'clash')).toBe(false);
  });

  test('age: trine and six harmony help, harm and punishment count against, destruction is not used', () => {
    const age = (dayBranch: Branch, year: Branch) =>
      judgeDay(first((d) => d.dayPillar.branch === dayBranch), DayPurpose.JOURNEY, [year]).signals.find((s) => s.kind === 'age');
    expect(age(Branch.SHEN, TY)).toEqual({ kind: 'age', person: 0, link: BranchLink.TRINE, value: 1 });
    expect(age(Branch.CHOU, TY)).toEqual({ kind: 'age', person: 0, link: BranchLink.SIX_HARMONY, value: 1 });
    expect(age(Branch.WEI, TY)).toEqual({ kind: 'age', person: 0, link: BranchLink.HARM, value: -1 });
    expect(age(Branch.MAO, TY)).toEqual({ kind: 'age', person: 0, link: BranchLink.PUNISHMENT, value: -1 });
    expect(age(Branch.YOU, TY)).toBeUndefined(); // Tý–Dậu is destruction only
  });

  test('a pair both joined and at odds gives no age signal: Tỵ person on a Thân day', () => {
    const than = first((d) => d.dayPillar.branch === Branch.SHEN);
    expect(judgeDay(than, DayPurpose.JOURNEY, [TI]).signals.some((s) => s.kind === 'age')).toBe(false);
  });

  test('two people together count at most ±1 for age', () => {
    const signals = [
      { kind: 'spirit', auspicious: true, value: 1 },
      { kind: 'age', person: 0, link: BranchLink.TRINE, value: 1 },
      { kind: 'age', person: 1, link: BranchLink.SIX_HARMONY, value: 1 },
    ] as const;
    expect(dayScore(signals)).toBe(2);
    expect(dayScore([signals[0], { kind: 'age', person: 0, link: BranchLink.HARM, value: -1 }, { kind: 'age', person: 1, link: BranchLink.HARM, value: -1 }])).toBe(0);
  });

  test('a mansion named for the purpose weighs double; otherwise its nature counts', () => {
    const sam = first((d) => d.mansion === Mansion.THREE_STARS);
    const m = (p: DayPurpose) => judgeDay(sam, p, [DAU]).signals.find((s) => s.kind === 'mansion');
    expect(m(DayPurpose.WEDDING)).toMatchObject({ specific: true, value: -2 });
    expect(m(DayPurpose.BUILDING)).toMatchObject({ specific: true, value: 2 });
    expect(m(DayPurpose.CONTRACT)).toMatchObject({ specific: false, value: 1 });
  });

  test('good hours are Hoàng đạo hours that clash with neither the day nor a person', () => {
    // A Tý day's Hoàng đạo hours are Tý, Sửu, Mão, Ngọ, Thân, Dậu; Ngọ clashes with the day, Mão with Dậu.
    const ty = first((d) => d.dayPillar.branch === Branch.ZI);
    expect(goodHours(ty, [DAU])).toEqual([Branch.ZI, Branch.CHOU, Branch.SHEN, Branch.YOU]);
    for (const d of days(FROM, 30)) {
      for (const h of goodHours(d, [TY, DAU])) {
        expect(d.auspiciousHours).toContain(h);
        expect([branchClash(d.dayPillar.branch), branchClash(TY), branchClash(DAU)]).not.toContain(h);
      }
    }
  });

  test('a judgement cannot be changed afterwards', () => {
    const j = judgeDay(day(FROM), DayPurpose.JOURNEY, [TY]);
    expect(Object.isFrozen(j.signals)).toBe(true);
    expect(Object.isFrozen(j.blocks)).toBe(true);
    expect(Object.isFrozen(j.hours)).toBe(true);
    expect(Object.isFrozen(DAY_PURPOSES)).toBe(true);
  });
});

describe('picking days', () => {
  test('ninety days give some days for every purpose, in date order, none ruled out', () => {
    for (const purpose of DAY_PURPOSES) {
      const picked = pickDays(FROM, 90, purpose, [TY]);
      expect(picked.length).toBeGreaterThan(0);
      expect(picked.length).toBeLessThan(90);
      for (const j of picked) {
        expect(j.level).not.toBeNull();
        expect(j.blocks).toHaveLength(0);
        expect(dayTaboos(j.day, purpose)).toHaveLength(0);
      }
      const order = picked.map((j) => dayNumber(j.day.date));
      expect([...order].sort((a, b) => a - b)).toEqual(order);
    }
  });

  test("a wedding for two is never on either person's clash day, a taboo day or a forbidden officer", () => {
    const forbidden = [DayOfficer.BALANCE, DayOfficer.DESTRUCTION, DayOfficer.DANGER, DayOfficer.CLOSE];
    for (const j of pickDays(FROM, 180, DayPurpose.WEDDING, [TY, DAU])) {
      expect([branchClash(TY), branchClash(DAU)]).not.toContain(j.day.dayPillar.branch);
      expect(dayTaboos(j.day, DayPurpose.WEDDING)).toHaveLength(0);
      expect(forbidden).not.toContain(j.day.officer);
    }
  });

  test('the span is a whole number of days, at most a year', () => {
    expect(() => pickDays(FROM, 0, DayPurpose.JOURNEY, [TY])).toThrow();
    expect(() => pickDays(FROM, 1.5, DayPurpose.JOURNEY, [TY])).toThrow();
    expect(() => pickDays(FROM, MAX_PICK_DAYS + 1, DayPurpose.JOURNEY, [TY])).toThrow();
  });

  test('a day is read for at least one person', () => {
    expect(() => judgeDay(day(FROM), DayPurpose.JOURNEY, [])).toThrow();
  });
});

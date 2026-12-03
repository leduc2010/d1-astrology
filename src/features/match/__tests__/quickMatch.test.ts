import { BranchBond, HouseMansion, yearPillar } from '@/engine';

import { QUICK_FIRST_YEAR, quickMatchOf, quickYears } from '../quickMatch';

describe('quick age match', () => {
  test('reads the folk years: stems, branches, nạp âm and cung phi', () => {
    // 1995 Ất Hợi woman, 1993 Quý Dậu man.
    const m = quickMatchOf({ year: 1995, male: false }, { year: 1993, male: true }, 2026);
    expect(m.first).toEqual(yearPillar(1995));
    expect(m.second).toEqual(yearPillar(1993));
    expect(Object.values(BranchBond)).toContain(m.folk.yearBranches);
    expect(Object.values(HouseMansion)).toContain(m.folk.mansion);
    expect(m.signals.map((s) => s.reason.kind)).toEqual(
      expect.arrayContaining(['naYin', 'yearStems', 'yearBranches', 'mansion', 'weddingYears']),
    );
    expect(m.wedding?.map((y) => y.year)).toEqual([2026, 2027, 2028]);
  });

  test('Tý and Ngọ clash; two people of one gender get no wedding years', () => {
    const m = quickMatchOf({ year: 1996, male: true }, { year: 1990, male: true }, 2026);
    expect(m.folk.yearBranches).toBe(BranchBond.CLASH);
    expect(m.wedding).toBeNull();
    expect(m.signals.some((s) => s.reason.kind === 'weddingYears')).toBe(false);
  });

  test('the wheel runs from the first year to this year', () => {
    const years = quickYears(2026);
    expect(years[0]).toBe(QUICK_FIRST_YEAR);
    expect(years.at(-1)).toBe(2026);
  });
});

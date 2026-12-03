import { initialOf } from '@/designsystem';
import { Branch, Stem } from '@/engine';
import en from '@/i18n/locales/en.json';

import cut from '../../../../assets/fonts/han-glyphs.json';
import { branchHan, stemHan } from '../ganZhiText';

/** The glyphs the cut Noto Serif TC holds (scripts/subset-han-font.sh). */
const CUT = new Set(Array.from(cut.glyphs));

const values = <T extends object>(e: T): number[] => Object.values(e).filter((v): v is number => typeof v === 'number');

describe('the cut Han font', () => {
  test('holds every stem, branch and the Tử Vi title the app draws in a Han style', () => {
    const drawn = [
      ...values(Stem).map((s) => stemHan(s as Stem)),
      ...values(Branch).map((b) => branchHan(b as Branch)),
      en.charts_ziwei_han,
    ];
    expect(drawn.join('')).toHaveLength(10 + 12 + 4);
    for (const glyph of Array.from(drawn.join(''))) expect(CUT.has(glyph)).toBe(true);
  });
});

describe('initialOf', () => {
  test('takes the first letter of a name, upper-cased, in any script', () => {
    expect(initialOf('  lan')).toBe('L');
    expect(initialOf('Đức')).toBe('Đ');
    expect(initialOf('민지')).toBe('민');
    expect(initialOf('')).toBe('');
  });
});

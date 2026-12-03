import { DIMENSIONS, DimensionLevel, ELEMENTS } from '@/engine';
import { STRING_KEYS } from '@/i18n/generated/keys';

import { coupleTagKey, levelTextKey } from '../matchText';

const LEVELS = [DimensionLevel.VERY_GOOD, DimensionLevel.GOOD, DimensionLevel.NURTURE, DimensionLevel.CHALLENGING];
const known = new Set<string>(STRING_KEYS);

describe('match content keys', () => {
  test('every dimension has a text for every level, romantic or not', () => {
    for (const d of DIMENSIONS) {
      for (const level of LEVELS) {
        expect(known).toContain(levelTextKey(d, level, true));
        expect(known).toContain(levelTextKey(d, level, false));
      }
    }
  });

  test('every ordered pair of elements has a couple tagline', () => {
    for (const a of ELEMENTS) {
      for (const b of ELEMENTS) {
        if (a <= b) expect(known).toContain(coupleTagKey([a, b]));
      }
    }
  });
});

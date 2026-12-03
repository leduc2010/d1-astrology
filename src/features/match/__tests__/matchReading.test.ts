import { resolveBirth } from '@/core/data';
import { birthClock, Relationship } from '@/core/model';
import { DIMENSIONS, MatchSystem } from '@/engine';

import { isRomantic, matchReadingOf, WEDDING_YEARS_AHEAD, WESTERN_ASPECTS_SHOWN } from '../matchReading';
import { OTHER, OWNER, TODAY } from '../testing/matchTestData';

const read = (relationship: Relationship, other = OTHER) =>
  matchReadingOf(resolveBirth(OWNER), resolveBirth(other), relationship, TODAY);

describe('MatchReading', () => {
  const partner = read(Relationship.PARTNER);

  test('both sides keep their names; five dimensions in order', () => {
    expect(partner.first.name).toBe('Lan');
    expect(partner.second.name).toBe('Minh');
    expect(partner.dimensions.dimensions.map((d) => d.dimension)).toEqual(DIMENSIONS);
  });

  test('the man is read as the groom even when he is the second person', () => {
    expect(partner.vedic.firstIsGroom).toBe(false);
  });

  test('Tử Vi needs both birth times; with them it is read', () => {
    expect(partner.ziwei).toBeNull();
    expect(partner.dimensions.dimensions.every((d) => d.signals.every((s) => s.system !== MatchSystem.ZIWEI))).toBe(true);
    const timed = read(Relationship.PARTNER, { ...OTHER, clock: birthClock(8, 30) });
    expect(timed.ziwei).not.toBeNull();
  });

  test('wedding years only for partners not yet married', () => {
    expect(partner.wedding?.map((y) => y.year)).toEqual(
      Array.from({ length: WEDDING_YEARS_AHEAD }, (_, i) => TODAY.year + i),
    );
    expect(read(Relationship.SPOUSE).wedding).toBeNull();
    expect(read(Relationship.FRIEND).wedding).toBeNull();
  });

  test('romance shapes the reading: spouse stars never count between friends or family', () => {
    expect(isRomantic(Relationship.PARTNER)).toBe(true);
    expect(isRomantic(Relationship.FAMILY)).toBe(false);
    const family = read(Relationship.FAMILY);
    const kinds = family.dimensions.dimensions.flatMap((d) => d.signals.map((s) => s.reason.kind));
    expect(kinds).not.toContain('spouseStar');
    expect(kinds).not.toContain('weddingYears');
  });

  test('at most eight cross aspects are listed; the reading is stable', () => {
    expect(partner.western.aspects.length).toBeLessThanOrEqual(WESTERN_ASPECTS_SHOWN);
    expect(read(Relationship.PARTNER)).toEqual(partner);
  });
});

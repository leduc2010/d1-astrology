import { resolveBirth } from '@/core/data';
import { birthClock, Relationship } from '@/core/model';

import { matchBond, matchFacts, matchPairKey } from '../matchFacts';
import { matchReadingOf } from '../matchReading';
import { isMatchReadingKind, matchReadingKeys, matchReadingTitleKey, PAID_MATCH_READINGS } from '../matchReadings';
import { OTHER, OWNER, TODAY } from '../testing/matchTestData';

const read = (relationship: Relationship) =>
  matchReadingOf(resolveBirth(OWNER), resolveBirth({ ...OTHER, clock: birthClock(8, 30) }), relationship, TODAY);

describe('match facts for the AI', () => {
  const facts = matchFacts(read(Relationship.PARTNER), 'en');

  test('name the two people A and B, never by name, place, birth date or clock time', () => {
    expect(facts).toMatch(/A is the reader, B the other person/);
    for (const leak of ['Lan', 'Minh', 'Hà Nội', 'Ha Noi', '1990', '1988', '15/5', '3/10', '12:00', '08:30']) {
      expect(facts).not.toContain(leak);
    }
  });

  test('are in English and carry the five dimensions, the kootas and the wedding years', () => {
    expect(facts).toMatch(/Bond: partner/);
    expect(facts).toMatch(/Emotion & understanding: /);
    expect(facts).toMatch(/Ashtakoot kootas \(no total is shown\): Varna \d\/1/);
    expect(facts).toMatch(new RegExp(`Wedding years ahead .*${TODAY.year}`));
  });

  test("names come in the reader's language, still without personal data", () => {
    const vi = matchFacts(read(Relationship.PARTNER), 'vi');
    expect(vi).toMatch(/đại vận/);
    for (const leak of ['Lan', 'Minh', 'Hà Nội', '1990', '1988']) expect(vi).not.toContain(leak);
  });

  test('friends get no wedding years, and their bond is named for the proxy', () => {
    const friends = matchFacts(read(Relationship.FRIEND), 'en');
    expect(friends).not.toMatch(/Wedding years/);
    expect(friends).toMatch(/Bond: friend/);
    expect(matchBond(Relationship.FAMILY)).toBe('family');
  });

  test('the pair key follows the birth data and the bond, not the date or a name', () => {
    const key = matchPairKey(OWNER, OTHER, Relationship.PARTNER);
    expect(matchPairKey(OWNER, { ...OTHER, name: 'Renamed' }, Relationship.PARTNER)).toBe(key);
    expect(matchPairKey(OWNER, OTHER, Relationship.FRIEND)).not.toBe(key);
    expect(matchPairKey(OWNER, { ...OTHER, clock: birthClock(8, 30) }, Relationship.PARTNER)).not.toBe(key);
    expect(key).not.toMatch(/1988|Minh/);
  });
});

describe('match reading keys', () => {
  test('the portrait is free; text keys follow the language, unlocks do not', () => {
    expect(PAID_MATCH_READINGS.has('portrait')).toBe(false);
    const vi = matchReadingKeys('abc', 'vi');
    const en = matchReadingKeys('abc', 'en');
    expect(vi.readingKey('love')).not.toBe(en.readingKey('love'));
    expect(vi.unlockKey('love')).toBe(en.unlockKey('love'));
    expect(isMatchReadingKind('tarot')).toBe(false);
  });

  test('the love reading is retitled for non-romantic bonds', () => {
    expect(matchReadingTitleKey('love', Relationship.PARTNER)).toBe('match_reading_love_title');
    expect(matchReadingTitleKey('love', Relationship.COLLEAGUE)).toBe('match_reading_love_title_other');
  });
});

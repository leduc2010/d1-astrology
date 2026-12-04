import { Relationship, type Partner } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { almanacDay, civilDate, DAY_PURPOSES, DayPurpose, dayNumber, judgeDay, pickDays, toCivil, VIETNAM_OFFSET } from '@/engine';
import { currentUiText } from '@/core/ui';

import {
  DEFAULT_RANGE,
  goodDaysOf,
  goodDaysState,
  mainSignals,
  monthChoices,
  OWNER,
  peopleOf,
  personIdOfKey,
  personIdsOf,
  purposeKey,
  purposeOfKey,
  rangeSpan,
  readFor,
} from '../goodDaysModel';
import { blockText, hoursText, purposeName, signalText } from '../goodDaysText';

const TODAY = civilDate(2026, 12, 4);
const partner = (id: number, relationship: Relationship, profile = TestProfiles.other): Partner => ({
  id,
  profile,
  relationship,
  addedOnEpochDay: 0,
});
const OUT_OF_RANGE = { ...TestProfiles.other, name: 'Old', date: TestProfiles.outOfRange };
const PARTNERS = [partner(3, Relationship.FRIEND, { ...TestProfiles.other, name: 'An' }), partner(5, Relationship.SPOUSE), partner(7, Relationship.FRIEND, OUT_OF_RANGE)];

describe('people', () => {
  test('the owner first, then saved people whose birth can be read; partners and spouses are romantic', () => {
    const people = peopleOf(TestProfiles.owner, PARTNERS);
    expect(people.map((p) => [p.id, p.name, p.romantic])).toEqual([
      [OWNER, 'Lan', false],
      [3, 'An', false],
      [5, 'Minh', true],
    ]);
    expect(peopleOf(null, PARTNERS).map((p) => p.id)).toEqual([3, 5]);
  });

  test('keys round-trip; unknown keys read as nothing', () => {
    for (const p of DAY_PURPOSES) expect(purposeOfKey(purposeKey(p))).toBe(p);
    expect(purposeOfKey('funeral')).toBeNull();
    expect(purposeOfKey(undefined)).toBeNull();
    expect(personIdOfKey('owner')).toBe(OWNER);
    expect(personIdOfKey('5')).toBe(5);
    expect(personIdOfKey('x')).toBeNull();
    expect(personIdOfKey('-1')).toBeNull();
    expect(personIdsOf('owner,5,owner,x,5')).toEqual([OWNER, 5]);
    expect(personIdsOf(undefined)).toEqual([]);
  });

  test('a wedding is read for two when a second person is chosen; anything else for one', () => {
    const [lan, an, minh] = peopleOf(TestProfiles.owner, PARTNERS);
    expect(readFor(DayPurpose.WEDDING, lan!, minh!).map((p) => p.name)).toEqual(['Lan', 'Minh']);
    expect(readFor(DayPurpose.OPENING, lan!, minh!).map((p) => p.name)).toEqual(['Lan']);
    expect(readFor(DayPurpose.WEDDING, lan!, lan!).map((p) => p.name)).toEqual(['Lan']);
    expect(readFor(DayPurpose.WEDDING, an!, null).map((p) => p.name)).toEqual(['An']);
  });
});

describe('range', () => {
  test('a span of days starts today', () => {
    expect(rangeSpan({ kind: 'days', days: 60 }, TODAY)).toEqual({ from: TODAY, days: 60 });
  });

  test('a month covers the whole month, or what is left of the current one', () => {
    expect(rangeSpan({ kind: 'month', year: 2027, month: 2 }, TODAY)).toEqual({ from: civilDate(2027, 2, 1), days: 28 });
    expect(rangeSpan({ kind: 'month', year: 2026, month: 12 }, TODAY)).toEqual({ from: TODAY, days: 28 });
  });

  test('the month list runs over the next twelve months, across the new year', () => {
    const months = monthChoices(TODAY);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual(civilDate(2027, 1, 1));
    expect(months[11]).toEqual(civilDate(2027, 12, 1));
    expect(monthChoices(civilDate(2027, 5, 31))[7]).toEqual(civilDate(2028, 1, 1));
  });
});

describe('results', () => {
  test('grouped by month, in order, the same days the engine picks', () => {
    const people = peopleOf(TestProfiles.owner, []);
    const months = goodDaysOf(DayPurpose.JOURNEY, people, { kind: 'days', days: 90 }, TODAY);
    const flat = months.flatMap((m) => m.days);
    const engine = pickDays(TODAY, 90, DayPurpose.JOURNEY, [people[0]!.year.branch]);
    expect(flat.map((j) => j.day.date)).toEqual(engine.map((j) => j.day.date));
    for (const m of months) for (const j of m.days) expect([j.day.date.year, j.day.date.month]).toEqual([m.first.year, m.first.month]);
    expect(goodDaysOf(DayPurpose.JOURNEY, [], DEFAULT_RANGE, TODAY)).toEqual([]);
  });

  test('a row shows the strongest reasons for the day first, then those against, at most three', () => {
    // 19 Jan 2027 for a Dậu person's wedding: Hoàng đạo +1, mansion Thất +2, Dậu–Tuất harm −1.
    const j = judgeDay(almanacDay(civilDate(2027, 1, 19), VIETNAM_OFFSET), DayPurpose.WEDDING, [9]);
    expect(mainSignals(j).map((s) => s.value)).toEqual([2, 1, -1]);
    expect(mainSignals(j, 2).map((s) => s.value)).toEqual([2, 1]);
  });
});

describe('state', () => {
  const choices = { purpose: DayPurpose.WEDDING, firstId: OWNER, secondId: undefined, range: DEFAULT_RANGE } as const;

  test('loading, then no profile when nobody can be read', () => {
    expect(goodDaysState(undefined, choices, TODAY).kind).toBe('Loading');
    expect(goodDaysState([], choices, TODAY).kind).toBe('NoProfile');
  });

  test('a wedding starts with the first saved partner or spouse; "no one" reads for one', () => {
    const people = peopleOf(TestProfiles.owner, PARTNERS);
    const ready = goodDaysState(people, choices, TODAY);
    if (ready.kind !== 'Ready') throw new Error('not ready');
    expect(ready.second?.name).toBe('Minh');
    expect(ready.readFor.map((p) => p.name)).toEqual(['Lan', 'Minh']);
    const alone = goodDaysState(people, { ...choices, secondId: null }, TODAY);
    if (alone.kind !== 'Ready') throw new Error('not ready');
    expect(alone.readFor.map((p) => p.name)).toEqual(['Lan']);
  });

  test("a wedding read for the owner's spouse starts with the owner as the second person", () => {
    const people = peopleOf(TestProfiles.owner, PARTNERS);
    const s = goodDaysState(people, { ...choices, firstId: 5 }, TODAY);
    if (s.kind !== 'Ready') throw new Error('not ready');
    expect(s.readFor.map((p) => p.name)).toEqual(['Minh', 'Lan']);
  });

  test('choosing the second person as the first leaves no second', () => {
    const people = peopleOf(TestProfiles.owner, PARTNERS);
    const s = goodDaysState(people, { ...choices, firstId: 5, secondId: 5 }, TODAY);
    if (s.kind !== 'Ready') throw new Error('not ready');
    expect(s.first.name).toBe('Minh');
    expect(s.second).toBeNull();
  });
});

describe('words', () => {
  const t = currentUiText();
  test('every purpose, reason and block reads as a line with the person in it', () => {
    for (const p of DAY_PURPOSES) expect(purposeName(t, p)).not.toBe('');
    const people = peopleOf(TestProfiles.owner, []);
    const days = goodDaysOf(DayPurpose.WEDDING, people, { kind: 'days', days: 180 }, TODAY).flatMap((m) => m.days);
    for (const j of days) {
      for (const s of j.signals) {
        const line = signalText(t, s, people, j.day.dayPillar.branch);
        expect(line).not.toBe('');
        if (s.kind === 'age') expect(line).toContain('Lan');
      }
    }
    // Every day, ruled out or not: an officer against the purpose never reads as suiting it.
    for (let i = 0; i < 60; i++) {
      const j = judgeDay(almanacDay(toCivil(dayNumber(TODAY) + i), VIETNAM_OFFSET), DayPurpose.WEDDING, [people[0]!.year.branch]);
      for (const s of j.signals) {
        const line = signalText(t, s, people, j.day.dayPillar.branch);
        if (s.kind === 'officer') expect(line).toMatch(s.value > 0 ? /suits/ : /against/);
      }
      for (const b of j.blocks) expect(blockText(t, b, people, j.day.dayPillar.branch)).not.toBe('');
    }
    const clash = blockText(t, { kind: 'clash', person: 0 }, people, people[0]!.year.branch);
    expect(clash).toContain('Lan');
    expect(blockText(t, { kind: 'taboo', taboo: 0 }, people, 0)).not.toBe('');
    expect(hoursText(t, [])).not.toBe('');
  });
});

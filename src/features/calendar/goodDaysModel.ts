import { resolveBirth } from '@/core/data';
import { Relationship, type BirthProfile, type Partner } from '@/core/model';
import {
  type CivilDate,
  civilDate,
  DAY_PURPOSES,
  DayPurpose,
  dayNumber,
  type DayJudgement,
  type DaySignal,
  pickDays,
  type StemBranch,
} from '@/engine';

/* The good-day picker (P14.2): who it reads for, over which days, and the results by month. */

/** URL keys of the purposes, so a day page can be opened for one. */
const PURPOSE_KEYS: Readonly<Record<DayPurpose, string>> = {
  [DayPurpose.WEDDING]: 'wedding',
  [DayPurpose.OPENING]: 'opening',
  [DayPurpose.BUILDING]: 'building',
  [DayPurpose.MOVE_IN]: 'move-in',
  [DayPurpose.JOURNEY]: 'journey',
  [DayPurpose.CONTRACT]: 'contract',
  [DayPurpose.NEW_POST]: 'new-post',
};
export const purposeKey = (purpose: DayPurpose): string => PURPOSE_KEYS[purpose];
export const purposeOfKey = (key: string | undefined): DayPurpose | null =>
  DAY_PURPOSES.find((p) => PURPOSE_KEYS[p] === key) ?? null;

/** The owner, or a saved person by id. */
export type PersonId = 'owner' | number;
export const OWNER: PersonId = 'owner';

export type PickPerson = {
  readonly id: PersonId;
  readonly name: string;
  /** The lunar year the person was born in: its branch is their age (tuổi). */
  readonly year: StemBranch;
  readonly romantic: boolean;
};

const lunarYearOf = (profile: BirthProfile): StemBranch | null => {
  try {
    return resolveBirth(profile).lunarYearPillar;
  } catch {
    return null;
  }
};

/** The owner first, then the saved people whose birth can be read, in their saved order. */
export function peopleOf(owner: BirthProfile | null | undefined, partners: readonly Partner[] | undefined): PickPerson[] {
  const out: PickPerson[] = [];
  const ownerYear = owner ? lunarYearOf(owner) : null;
  if (owner && ownerYear) out.push({ id: OWNER, name: owner.name, year: ownerYear, romantic: false });
  for (const p of partners ?? []) {
    const year = lunarYearOf(p.profile);
    if (year === null) continue;
    const romantic = p.relationship === Relationship.PARTNER || p.relationship === Relationship.SPOUSE;
    out.push({ id: p.id, name: p.profile.name, year, romantic });
  }
  return out;
}

export const personIdKey = (id: PersonId): string => String(id);
export const personIdOfKey = (key: string): PersonId | null => {
  if (key === OWNER) return OWNER;
  const n = Number(key);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/** Person ids from a comma list of keys ("owner,5"), unreadable keys and repeats dropped. */
export function personIdsOf(keys: string | undefined): PersonId[] {
  const out: PersonId[] = [];
  for (const key of (keys ?? '').split(',')) {
    const id = personIdOfKey(key);
    if (id !== null && !out.includes(id)) out.push(id);
  }
  return out;
}

export type PickRange =
  | { readonly kind: 'days'; readonly days: number }
  | { readonly kind: 'month'; readonly year: number; readonly month: number };

export const DAY_SPANS: readonly number[] = [30, 60, 90];
export const DEFAULT_RANGE: PickRange = { kind: 'days', days: 60 };
/** How many months after this one the month list offers. */
export const MONTHS_AHEAD = 12;

const firstOfMonth = (year: number, month: number): CivilDate =>
  month > 12 ? civilDate(year + 1, month - 12, 1) : civilDate(year, month, 1);

/** The months after [today]'s month that can be picked, nearest first. */
export function monthChoices(today: CivilDate): CivilDate[] {
  return Array.from({ length: MONTHS_AHEAD }, (_, i) => firstOfMonth(today.year, today.month + 1 + i));
}

/** The first day and the number of days [range] covers, never before [today]. */
export function rangeSpan(range: PickRange, today: CivilDate): { from: CivilDate; days: number } {
  if (range.kind === 'days') return { from: today, days: range.days };
  const first = civilDate(range.year, range.month, 1);
  const next = firstOfMonth(range.year, range.month + 1);
  const start = dayNumber(first) < dayNumber(today) ? today : first;
  return { from: start, days: Math.max(1, dayNumber(next) - dayNumber(start)) };
}

export type GoodDaysMonth = { readonly first: CivilDate; readonly days: readonly DayJudgement[] };

/** The recommended days for [purpose] and [people] over [range], grouped by calendar month. */
export function goodDaysOf(purpose: DayPurpose, people: readonly PickPerson[], range: PickRange, today: CivilDate): GoodDaysMonth[] {
  if (people.length === 0) return [];
  const { from, days } = rangeSpan(range, today);
  const picked = pickDays(from, days, purpose, people.map((p) => p.year.branch));
  const months: { first: CivilDate; days: DayJudgement[] }[] = [];
  for (const j of picked) {
    const last = months[months.length - 1];
    const { year, month } = j.day.date;
    if (last && last.first.year === year && last.first.month === month) last.days.push(j);
    else months.push({ first: civilDate(year, month, 1), days: [j] });
  }
  return months;
}

/** The reasons a row shows: the strongest in the day's favour first, then any against, at most [max]. */
export function mainSignals(judgement: DayJudgement, max = 3): DaySignal[] {
  const good = judgement.signals.filter((s) => s.value > 0).sort((a, b) => b.value - a.value);
  const bad = judgement.signals.filter((s) => s.value < 0).sort((a, b) => a.value - b.value);
  return [...good, ...bad].slice(0, max);
}

/** Who a purpose is read for: two people for a wedding when a second is chosen, else one. */
export function readFor(purpose: DayPurpose, first: PickPerson | null, second: PickPerson | null): PickPerson[] {
  if (first === null) return [];
  return purpose === DayPurpose.WEDDING && second !== null && second.id !== first.id ? [first, second] : [first];
}

/**
 * The second person a wedding starts with: the owner when [first] is the owner's partner or
 * spouse, else the first saved partner or spouse, if any.
 */
export function defaultSecond(people: readonly PickPerson[], first: PickPerson): PickPerson | null {
  if (first.id !== OWNER && first.romantic) return people.find((p) => p.id === OWNER) ?? null;
  return people.find((p) => p.id !== OWNER && p.id !== first.id && p.romantic) ?? null;
}

export type GoodDaysState =
  | { readonly kind: 'Loading' }
  | { readonly kind: 'NoProfile' }
  | {
      readonly kind: 'Ready';
      readonly today: CivilDate;
      readonly people: readonly PickPerson[];
      readonly purpose: DayPurpose;
      readonly first: PickPerson;
      /** The wedding's second person; null when none is chosen. */
      readonly second: PickPerson | null;
      readonly range: PickRange;
      /** Who the days are read for, in order. */
      readonly readFor: readonly PickPerson[];
      readonly months: readonly GoodDaysMonth[];
    };

export type GoodDaysChoices = {
  readonly purpose: DayPurpose;
  readonly firstId: PersonId;
  /** undefined: not chosen yet, so the first saved partner or spouse; null: no second person. */
  readonly secondId: PersonId | null | undefined;
  readonly range: PickRange;
};

/** The picker's state for [choices]; [people] undefined while the profile and saved people load. */
export function goodDaysState(people: readonly PickPerson[] | undefined, choices: GoodDaysChoices, today: CivilDate): GoodDaysState {
  if (people === undefined) return { kind: 'Loading' };
  const first = people.find((p) => p.id === choices.firstId) ?? people[0];
  if (!first) return { kind: 'NoProfile' };
  const others = people.filter((p) => p.id !== first.id);
  const second = choices.secondId === undefined ? defaultSecond(people, first) : others.find((p) => p.id === choices.secondId) ?? null;
  const read = readFor(choices.purpose, first, second);
  return {
    kind: 'Ready',
    today,
    people,
    purpose: choices.purpose,
    first,
    second,
    range: choices.range,
    readFor: read,
    months: goodDaysOf(choices.purpose, read, choices.range, today),
  };
}

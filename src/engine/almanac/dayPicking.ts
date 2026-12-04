import { Branch, branchClash } from '../ganzhi/ganzhi';
import { BranchLink, branchLinks } from '../match/baziBond';
import type { CivilDate } from '../time/civilDate';
import { dayNumber, toCivil } from '../time/julianDay';
import { require } from '../util';
import { almanacDay, CALENDAR_OFFSET, DayOfficer, Mansion, type DayAlmanac } from './almanac';

/**
 * Choosing a good day for an undertaking (xem ngày tốt theo việc), RN-only (P14).
 *
 * Each day is read as a list of signals, the same way P13 reads a pair: the day spirit (Hoàng đạo
 * or Hắc đạo), the day officer and the lunar mansion for this purpose, and how the day's branch
 * meets each person's year branch. Some things rule a day out whatever else it has: the general
 * taboo days, an officer the tradition forbids for this purpose, and a day that clashes with a
 * person's year. What is left is ranked Very good / Good / Usable; there is never a score shown.
 * A Hắc đạo day is at most Usable: many almanacs would not choose one for a big undertaking.
 * The people's ages together count at most ±1, so a wedding read for two is not favoured over a
 * day read for one.
 *
 * The tables are the parts traditional sources agree on, cross-checked in December 2026 against
 * the Qing almanac 欽定協紀辨方書 (卷10), the Vietnamese almanac text (lichvannien365 and others),
 * lichamduong, thanglongdaoquan, sonchu, huyenbi and Chinese 建除 / 二十八宿 pages. Where sources
 * disagree, the cell is left neutral (no signal). Sát Chủ is left out: its tables disagree.
 */

/** The undertakings the picker knows. */
export enum DayPurpose {
  WEDDING,
  OPENING,
  BUILDING,
  MOVE_IN,
  JOURNEY,
  CONTRACT,
  NEW_POST,
}
export const DAY_PURPOSES: readonly DayPurpose[] = Object.freeze([
  DayPurpose.WEDDING,
  DayPurpose.OPENING,
  DayPurpose.BUILDING,
  DayPurpose.MOVE_IN,
  DayPurpose.JOURNEY,
  DayPurpose.CONTRACT,
  DayPurpose.NEW_POST,
]);

/** Days the tradition avoids whatever the purpose (Không Phòng only for weddings). */
export enum DayTaboo {
  /** Tam Nương: lunar days 3, 7, 13, 18, 22, 27. */
  TAM_NUONG,
  /** Nguyệt Kỵ: lunar days 5, 14, 23. */
  NGUYET_KY,
  /** Dương Công Kỵ Nhật: thirteen fixed lunar dates a year. */
  DUONG_CONG,
  /** Thọ Tử: one day branch per lunar month. */
  THO_TU,
  /** Không Phòng: three day branches per season, weddings only. */
  KHONG_PHONG,
}

export enum DayLevel {
  VERY_GOOD,
  GOOD,
  USABLE,
}

/** One thing in a day's favour or against it; [value] is +2 … −2. */
export type DaySignal =
  | { readonly kind: 'spirit'; readonly auspicious: boolean; readonly value: number }
  | { readonly kind: 'officer'; readonly officer: DayOfficer; readonly value: number }
  /** [specific] when the mansion is named for this purpose, not only by its general nature. */
  | { readonly kind: 'mansion'; readonly mansion: Mansion; readonly specific: boolean; readonly value: number }
  /** [person] indexes the people the day was read for. */
  | { readonly kind: 'age'; readonly person: number; readonly link: BranchLink; readonly value: number };

/** Why a day is ruled out. */
export type DayBlock =
  | { readonly kind: 'taboo'; readonly taboo: DayTaboo }
  | { readonly kind: 'officer'; readonly officer: DayOfficer }
  | { readonly kind: 'clash'; readonly person: number };

export interface DayJudgement {
  readonly day: DayAlmanac;
  readonly purpose: DayPurpose;
  /** null when the day is ruled out or too weak to recommend. */
  readonly level: DayLevel | null;
  readonly signals: readonly DaySignal[];
  readonly blocks: readonly DayBlock[];
  /** Good hours: Hoàng đạo hours that clash neither with the day nor with any person's year. */
  readonly hours: readonly Branch[];
}

// ---------------------------------------------------------------- tables

const P = DayPurpose;
type PurposeSet = readonly DayPurpose[];
type Verdict = { readonly good: PurposeSet; readonly bad: PurposeSet };
const v = (good: PurposeSet, bad: PurposeSet): Verdict => ({ good, bad });

/** Thập nhị trực × purpose, majority view; disputed cells are in neither list. */
const OFFICER_VERDICTS: Readonly<Record<DayOfficer, Verdict>> = {
  [DayOfficer.ESTABLISH]: v([P.JOURNEY, P.NEW_POST], [P.BUILDING]),
  [DayOfficer.REMOVE]: v([], [P.OPENING, P.CONTRACT]),
  [DayOfficer.FULL]: v([P.OPENING, P.JOURNEY, P.CONTRACT], [P.MOVE_IN, P.NEW_POST]),
  [DayOfficer.BALANCE]: v([], [P.WEDDING, P.OPENING, P.MOVE_IN, P.JOURNEY, P.CONTRACT, P.NEW_POST]),
  [DayOfficer.STABLE]: v([P.WEDDING, P.OPENING, P.CONTRACT], [P.JOURNEY]),
  [DayOfficer.INITIATE]: v([P.BUILDING], [P.OPENING, P.MOVE_IN, P.JOURNEY, P.CONTRACT]),
  [DayOfficer.DESTRUCTION]: v([], [P.WEDDING, P.OPENING, P.BUILDING, P.MOVE_IN, P.CONTRACT, P.NEW_POST]),
  [DayOfficer.DANGER]: v([], [P.WEDDING, P.OPENING, P.BUILDING, P.MOVE_IN]),
  [DayOfficer.SUCCESS]: v([P.WEDDING, P.OPENING, P.BUILDING, P.JOURNEY, P.CONTRACT, P.NEW_POST], []),
  [DayOfficer.RECEIVE]: v([], [P.MOVE_IN, P.JOURNEY, P.NEW_POST]),
  [DayOfficer.OPEN]: v([P.OPENING, P.BUILDING, P.MOVE_IN, P.JOURNEY, P.NEW_POST], []),
  [DayOfficer.CLOSE]: v([], [P.WEDDING, P.OPENING, P.BUILDING, P.MOVE_IN, P.JOURNEY, P.NEW_POST]),
};

type MansionRow = { readonly auspicious: boolean } & Verdict;
const cat = (good: PurposeSet = [], bad: PurposeSet = []): MansionRow => ({ auspicious: true, good, bad });
const hung = (good: PurposeSet = [], bad: PurposeSet = []): MansionRow => ({ auspicious: false, good, bad });

/** Nhị thập bát tú: 14 cát, 14 hung, and the purposes each is named for where sources agree. */
const MANSION_ROWS: Readonly<Record<Mansion, MansionRow>> = {
  [Mansion.HORN]: cat([P.WEDDING, P.BUILDING, P.NEW_POST]),
  [Mansion.NECK]: hung([], [P.WEDDING, P.BUILDING, P.NEW_POST]),
  [Mansion.ROOT]: hung([], [P.WEDDING, P.BUILDING, P.JOURNEY]),
  [Mansion.ROOM]: cat([P.WEDDING, P.BUILDING, P.JOURNEY]),
  [Mansion.HEART]: hung([], [P.WEDDING, P.BUILDING]),
  [Mansion.TAIL]: cat([P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.WINNOWING_BASKET]: cat([P.OPENING, P.BUILDING]),
  [Mansion.DIPPER]: cat([P.OPENING, P.BUILDING, P.CONTRACT, P.NEW_POST]),
  [Mansion.OX]: hung([], [P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.GIRL]: hung([], [P.OPENING, P.BUILDING]),
  [Mansion.EMPTINESS]: hung([], [P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.ROOFTOP]: hung([], [P.OPENING, P.BUILDING]),
  [Mansion.ENCAMPMENT]: cat([P.WEDDING, P.OPENING, P.BUILDING, P.JOURNEY]),
  [Mansion.WALL]: cat([P.WEDDING, P.OPENING, P.BUILDING, P.CONTRACT]),
  [Mansion.LEGS]: hung([P.BUILDING], [P.OPENING]),
  [Mansion.BOND]: cat([P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.STOMACH]: cat([P.WEDDING, P.BUILDING]),
  [Mansion.HAIRY_HEAD]: hung([P.BUILDING], [P.WEDDING, P.OPENING, P.JOURNEY]),
  [Mansion.NET]: cat([P.WEDDING, P.OPENING, P.BUILDING, P.JOURNEY]),
  [Mansion.TURTLE_BEAK]: hung([], [P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.THREE_STARS]: cat([P.OPENING, P.BUILDING, P.JOURNEY], [P.WEDDING]),
  [Mansion.WELL]: cat([P.OPENING, P.BUILDING, P.NEW_POST]),
  [Mansion.GHOST]: hung([], [P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.WILLOW]: hung([], [P.OPENING, P.BUILDING]),
  [Mansion.STAR]: hung([P.BUILDING], [P.OPENING]),
  [Mansion.EXTENDED_NET]: cat([P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.WINGS]: hung([], [P.WEDDING, P.OPENING, P.BUILDING]),
  [Mansion.CHARIOT]: cat([P.WEDDING, P.BUILDING, P.JOURNEY, P.NEW_POST]),
};

const TAM_NUONG_DAYS: readonly number[] = [3, 7, 13, 18, 22, 27];
const NGUYET_KY_DAYS: readonly number[] = [5, 14, 23];
/** Lunar [month, day]; within a year each date is 28 days after the one before, counting 30-day months. */
const DUONG_CONG_DATES: readonly (readonly [number, number])[] = [
  [1, 13], [2, 11], [3, 9], [4, 7], [5, 5], [6, 3], [7, 1], [7, 29], [8, 27], [9, 25], [10, 23], [11, 21], [12, 19],
];
/** Thọ Tử: the day branch for each lunar month 1 … 12 (branch only, as Ngọc Hạp gives it). */
const THO_TU_BRANCHES: readonly Branch[] = [
  Branch.XU, Branch.CHEN, Branch.HAI, Branch.SI, Branch.ZI, Branch.WU,
  Branch.CHOU, Branch.WEI, Branch.YIN, Branch.SHEN, Branch.MAO, Branch.YOU,
];
/** Không Phòng: the day branches for each season of lunar months (1–3, 4–6, 7–9, 10–12). */
const KHONG_PHONG_BRANCHES: readonly (readonly Branch[])[] = [
  [Branch.CHEN, Branch.SI, Branch.ZI],
  [Branch.XU, Branch.HAI, Branch.WEI],
  [Branch.MAO, Branch.YIN, Branch.WU],
  [Branch.YOU, Branch.SHEN, Branch.CHOU],
];

const SPIRIT_VALUE = 1;
const OFFICER_VALUE = 2;
const MANSION_VALUE = 1;
const MANSION_SPECIFIC_VALUE = 2;
const AGE_VALUE = 1;
/** The people's age signals together are held within ±1. */
const AGE_LIMIT = 1;
const LEVEL_VERY_GOOD = 4;
const LEVEL_GOOD = 2;
const LEVEL_USABLE = 1;
/** The picker reads at most a year ahead. */
export const MAX_PICK_DAYS = 366;

// ---------------------------------------------------------------- reading one day

/** The general taboos on [day] for [purpose]; a leap month counts as its month number. */
export function dayTaboos(day: DayAlmanac, purpose: DayPurpose): DayTaboo[] {
  const { month, day: lunarDay } = day.lunar;
  const branch = day.dayPillar.branch;
  const out: DayTaboo[] = [];
  if (TAM_NUONG_DAYS.includes(lunarDay)) out.push(DayTaboo.TAM_NUONG);
  if (NGUYET_KY_DAYS.includes(lunarDay)) out.push(DayTaboo.NGUYET_KY);
  if (DUONG_CONG_DATES.some(([m, d]) => m === month && d === lunarDay)) out.push(DayTaboo.DUONG_CONG);
  if (THO_TU_BRANCHES[month - 1] === branch) out.push(DayTaboo.THO_TU);
  if (purpose === DayPurpose.WEDDING && KHONG_PHONG_BRANCHES[Math.floor((month - 1) / 3)]!.includes(branch)) {
    out.push(DayTaboo.KHONG_PHONG);
  }
  return out;
}

function officerSignal(officer: DayOfficer, purpose: DayPurpose): DaySignal | null {
  const verdict = OFFICER_VERDICTS[officer];
  if (verdict.good.includes(purpose)) return { kind: 'officer', officer, value: OFFICER_VALUE };
  if (verdict.bad.includes(purpose)) return { kind: 'officer', officer, value: -OFFICER_VALUE };
  return null;
}

function mansionSignal(mansion: Mansion, purpose: DayPurpose): DaySignal {
  const row = MANSION_ROWS[mansion];
  if (row.good.includes(purpose)) return { kind: 'mansion', mansion, specific: true, value: MANSION_SPECIFIC_VALUE };
  if (row.bad.includes(purpose)) return { kind: 'mansion', mansion, specific: true, value: -MANSION_SPECIFIC_VALUE };
  return { kind: 'mansion', mansion, specific: false, value: row.auspicious ? MANSION_VALUE : -MANSION_VALUE };
}

const GOOD_LINKS: readonly BranchLink[] = [BranchLink.SIX_HARMONY, BranchLink.TRINE];
/** Hình and hại count lightly against; phá is not used (as in the match reading). */
const BAD_LINKS: readonly BranchLink[] = [BranchLink.HARM, BranchLink.PUNISHMENT];

/**
 * How the day's branch meets one person's year branch; a clash is a block, not a signal. A pair
 * that is both joined and at odds (Tỵ–Thân: six harmony and punishment) gives no signal.
 */
function ageSignal(dayBranch: Branch, yearBranch: Branch, person: number): DaySignal | null {
  const links = branchLinks(dayBranch, yearBranch);
  const good = links.find((l) => GOOD_LINKS.includes(l));
  const bad = links.find((l) => BAD_LINKS.includes(l));
  if (good !== undefined && bad !== undefined) return null;
  if (good !== undefined) return { kind: 'age', person, link: good, value: AGE_VALUE };
  if (bad !== undefined) return { kind: 'age', person, link: bad, value: -AGE_VALUE };
  return null;
}

/** Hoàng đạo hours of [day] that clash neither with the day's branch nor with a person's year. */
export function goodHours(day: DayAlmanac, years: readonly Branch[]): Branch[] {
  const clashing = new Set([day.dayPillar.branch, ...years].map(branchClash));
  return day.auspiciousHours.filter((h) => !clashing.has(h));
}

/** The sum the level is read from: every signal, with the age signals together held within ±1. */
export function dayScore(signals: readonly DaySignal[]): number {
  let age = 0;
  let rest = 0;
  for (const s of signals) {
    if (s.kind === 'age') age += s.value;
    else rest += s.value;
  }
  return rest + Math.max(-AGE_LIMIT, Math.min(AGE_LIMIT, age));
}

function levelOf(score: number, auspicious: boolean): DayLevel | null {
  if (score < LEVEL_USABLE) return null;
  if (!auspicious) return DayLevel.USABLE;
  if (score >= LEVEL_VERY_GOOD) return DayLevel.VERY_GOOD;
  if (score >= LEVEL_GOOD) return DayLevel.GOOD;
  return DayLevel.USABLE;
}

/**
 * Reads [day] for [purpose] and the people with year branches [years] (one person, or the two of a
 * wedding). Everything is kept, so a day page can say why a day is ruled out.
 */
export function judgeDay(day: DayAlmanac, purpose: DayPurpose, years: readonly Branch[]): DayJudgement {
  require(years.length > 0, 'a day is read for at least one person');
  const branch = day.dayPillar.branch;
  const blocks: DayBlock[] = dayTaboos(day, purpose).map((taboo) => ({ kind: 'taboo', taboo }));
  const officer = officerSignal(day.officer, purpose);
  if (officer !== null && officer.value < 0) blocks.push({ kind: 'officer', officer: day.officer });
  years.forEach((year, person) => {
    if (branchClash(year) === branch) blocks.push({ kind: 'clash', person });
  });
  const signals: DaySignal[] = [
    { kind: 'spirit', auspicious: day.isAuspiciousDay, value: day.isAuspiciousDay ? SPIRIT_VALUE : -SPIRIT_VALUE },
    ...(officer === null ? [] : [officer]),
    mansionSignal(day.mansion, purpose),
    ...years.map((year, person) => ageSignal(branch, year, person)).filter((s): s is DaySignal => s !== null),
  ];
  return Object.freeze({
    day,
    purpose,
    level: blocks.length > 0 ? null : levelOf(dayScore(signals), day.isAuspiciousDay),
    signals: Object.freeze(signals.map((s) => Object.freeze(s))),
    blocks: Object.freeze(blocks.map((b) => Object.freeze(b))),
    hours: Object.freeze(goodHours(day, years)),
  });
}

/**
 * The recommended days from [from] (inclusive) over the next [days] for [purpose] and the people
 * with year branches [years], in date order. Ruled-out and weak days are left out. The days are
 * read on the Vietnamese calendar ([CALENDAR_OFFSET]), like every printed almanac.
 */
export function pickDays(
  from: CivilDate,
  days: number,
  purpose: DayPurpose,
  years: readonly Branch[],
  utcOffsetHours: number = CALENDAR_OFFSET,
): DayJudgement[] {
  require(Number.isInteger(days) && days > 0 && days <= MAX_PICK_DAYS, `days out of range: ${days}`);
  const start = dayNumber(from);
  const out: DayJudgement[] = [];
  for (let d = start; d < start + days; d++) {
    const judgement = judgeDay(almanacDay(toCivil(d), utcOffsetHours), purpose, years);
    if (judgement.level !== null) out.push(judgement);
  }
  return out;
}

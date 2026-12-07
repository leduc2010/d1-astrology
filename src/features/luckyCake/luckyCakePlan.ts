import { todayEpochDay } from '@/core/model';
import { type CivilDate, isoDate, parseIsoDate } from '@/engine';
import type { StringKey } from '@/i18n';

/** Local hour of the morning lucky cake (device time). */
export const LUCKY_CAKE_HOUR = 8;
/**
 * How many mornings are booked ahead. A repeating trigger would show the same text every day, so
 * each morning gets its own dated notification instead; opening the app books the window again.
 * Well under iOS's 64 pending local notifications.
 */
export const LUCKY_CAKE_DAYS_AHEAD = 30;
/** The lucky lines, `lucky_cake_line_01` … `lucky_cake_line_30`. */
export const LUCKY_CAKE_LINE_COUNT = 30;
/** Every notification this feature books starts with this id, so it can cancel only its own. */
export const LUCKY_CAKE_ID_PREFIX = 'lucky-cake-';

const pad2 = (value: number): string => String(value).padStart(2, '0');

/** All line keys in order. */
export const LUCKY_CAKE_LINE_KEYS: readonly StringKey[] = Object.freeze(
  Array.from({ length: LUCKY_CAKE_LINE_COUNT }, (_, i) => `lucky_cake_line_${pad2(i + 1)}` as StringKey),
);

/** The small step that goes with each line, `lucky_cake_tip_01` … `lucky_cake_tip_30`, shown on its page. */
export const LUCKY_CAKE_TIP_KEYS: readonly StringKey[] = Object.freeze(
  Array.from({ length: LUCKY_CAKE_LINE_COUNT }, (_, i) => `lucky_cake_tip_${pad2(i + 1)}` as StringKey),
);

const lineIndex = (epochDay: number): number =>
  ((epochDay % LUCKY_CAKE_LINE_COUNT) + LUCKY_CAKE_LINE_COUNT) % LUCKY_CAKE_LINE_COUNT;

/** The line of a given local day: one after another, so two days in a row never repeat. */
export function luckyCakeLineKey(epochDay: number): StringKey {
  return LUCKY_CAKE_LINE_KEYS[lineIndex(epochDay)];
}

/** The small step for the same day as [luckyCakeLineKey]. */
export function luckyCakeTipKey(epochDay: number): StringKey {
  return LUCKY_CAKE_TIP_KEYS[lineIndex(epochDay)];
}

/** Days since 1970-01-01 of a calendar date, the same count the mornings are planned with. */
export function luckyCakeEpochDay(date: CivilDate): number {
  return todayEpochDay(new Date(date.year, date.month - 1, date.day));
}

/** The page a morning opens (expo-router path): `/lucky-cake/2031-05-09`. */
export const LUCKY_CAKE_PATH_PREFIX = '/lucky-cake/';

export function luckyCakeUrl(date: CivilDate): string {
  return `${LUCKY_CAKE_PATH_PREFIX}${isoDate(date)}`;
}

/** The day of a lucky cake page path, or null for anything else. */
export function luckyCakeDayOfUrl(url: unknown): CivilDate | null {
  if (typeof url !== 'string' || !url.startsWith(LUCKY_CAKE_PATH_PREFIX)) return null;
  return parseIsoDate(url.slice(LUCKY_CAKE_PATH_PREFIX.length));
}

export interface LuckyCakeMorning {
  /** `lucky-cake-YYYY-MM-DD`, the local date. */
  readonly id: string;
  /** 08:00 device time that day. */
  readonly date: Date;
  /** The local calendar day, for the page the notification opens. */
  readonly day: CivilDate;
  readonly lineKey: StringKey;
}

const localDate = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/**
 * The id of today's morning (local date of [now]), booked or not. A sync after 08:00 plans from
 * tomorrow but must not cancel this one: an inexact alarm may still be waiting to be delivered.
 */
export function luckyCakeTodayId(now: Date): string {
  return `${LUCKY_CAKE_ID_PREFIX}${localDate(now)}`;
}

/**
 * The next [count] mornings at 08:00 local time: today's if 08:00 is still ahead, else from tomorrow.
 * Built from local date parts, so a daylight-saving change keeps the clock time.
 */
export function planLuckyCakeMornings(now: Date, count: number = LUCKY_CAKE_DAYS_AHEAD): readonly LuckyCakeMorning[] {
  const at = (dayOffset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, LUCKY_CAKE_HOUR, 0, 0, 0);
  const first = at(0).getTime() > now.getTime() ? 0 : 1;
  return Object.freeze(
    Array.from({ length: Math.max(0, count) }, (_, i) => {
      const date = at(first + i);
      return Object.freeze({
        id: `${LUCKY_CAKE_ID_PREFIX}${localDate(date)}`,
        date,
        day: Object.freeze({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() }),
        lineKey: luckyCakeLineKey(todayEpochDay(date)),
      });
    }),
  );
}

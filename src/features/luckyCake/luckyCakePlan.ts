import { todayEpochDay } from '@/core/model';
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

/** The line of a given local day: one after another, so two days in a row never repeat. */
export function luckyCakeLineKey(epochDay: number): StringKey {
  const index = ((epochDay % LUCKY_CAKE_LINE_COUNT) + LUCKY_CAKE_LINE_COUNT) % LUCKY_CAKE_LINE_COUNT;
  return LUCKY_CAKE_LINE_KEYS[index];
}

export interface LuckyCakeMorning {
  /** `lucky-cake-YYYY-MM-DD`, the local date. */
  readonly id: string;
  /** 08:00 device time that day. */
  readonly date: Date;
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
        lineKey: luckyCakeLineKey(todayEpochDay(date)),
      });
    }),
  );
}

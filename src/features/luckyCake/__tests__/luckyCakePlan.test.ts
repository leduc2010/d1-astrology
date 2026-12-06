import { todayEpochDay } from '@/core/model';
import en from '@/i18n/locales/en.json';
import { STRING_KEYS } from '@/i18n/generated/keys';
import {
  LUCKY_CAKE_DAYS_AHEAD,
  LUCKY_CAKE_HOUR,
  LUCKY_CAKE_LINE_COUNT,
  LUCKY_CAKE_LINE_KEYS,
  luckyCakeLineKey,
  luckyCakeTodayId,
  planLuckyCakeMornings,
} from '../luckyCakePlan';

const english: Record<string, unknown> = en;
const englishText = (key: string): string => {
  const text = english[key];
  return typeof text === 'string' ? text : '';
};

describe('lucky cake lines', () => {
  test('every line key exists and has English text', () => {
    expect(LUCKY_CAKE_LINE_KEYS).toHaveLength(LUCKY_CAKE_LINE_COUNT);
    for (const key of LUCKY_CAKE_LINE_KEYS) {
      expect(STRING_KEYS).toContain(key);
      expect(englishText(key).trim().length).toBeGreaterThan(0);
    }
  });

  test('lines are all different', () => {
    const texts = LUCKY_CAKE_LINE_KEYS.map((key) => englishText(key));
    expect(new Set(texts).size).toBe(texts.length);
  });

  test('the line turns over each day and comes back after the full cycle', () => {
    const day = 20_000;
    expect(luckyCakeLineKey(day)).not.toBe(luckyCakeLineKey(day + 1));
    expect(luckyCakeLineKey(day)).toBe(luckyCakeLineKey(day + LUCKY_CAKE_LINE_COUNT));
    const month = Array.from({ length: LUCKY_CAKE_LINE_COUNT }, (_, i) => luckyCakeLineKey(day + i));
    expect(new Set(month).size).toBe(LUCKY_CAKE_LINE_COUNT);
  });

  test('days before the epoch still pick a valid line', () => {
    expect(LUCKY_CAKE_LINE_KEYS).toContain(luckyCakeLineKey(-1));
    expect(luckyCakeLineKey(-1)).toBe(LUCKY_CAKE_LINE_KEYS[LUCKY_CAKE_LINE_COUNT - 1]);
  });
});

describe('planLuckyCakeMornings', () => {
  test('starts today while 08:00 is still ahead', () => {
    const plan = planLuckyCakeMornings(new Date(2031, 4, 9, 7, 59));
    expect(plan[0].id).toBe('lucky-cake-2031-05-09');
    expect(plan[0].date).toEqual(new Date(2031, 4, 9, LUCKY_CAKE_HOUR, 0, 0, 0));
  });

  test('starts tomorrow at or after 08:00', () => {
    expect(planLuckyCakeMornings(new Date(2031, 4, 9, 8, 0))[0].id).toBe('lucky-cake-2031-05-10');
    expect(planLuckyCakeMornings(new Date(2031, 4, 9, 21, 30))[0].id).toBe('lucky-cake-2031-05-10');
  });

  test('books one morning a day for the whole window, across month ends', () => {
    const plan = planLuckyCakeMornings(new Date(2031, 0, 20, 12, 0));
    expect(plan).toHaveLength(LUCKY_CAKE_DAYS_AHEAD);
    expect(new Set(plan.map((m) => m.id)).size).toBe(LUCKY_CAKE_DAYS_AHEAD);
    expect(plan[11].id).toBe('lucky-cake-2031-02-01');
    for (const morning of plan) {
      expect(morning.date.getHours()).toBe(LUCKY_CAKE_HOUR);
      expect(morning.date.getMinutes()).toBe(0);
      expect(morning.lineKey).toBe(luckyCakeLineKey(todayEpochDay(morning.date)));
    }
  });

  test('two mornings in a row never share a line', () => {
    const plan = planLuckyCakeMornings(new Date(2031, 0, 20, 12, 0));
    for (let i = 1; i < plan.length; i += 1) {
      expect(plan[i].lineKey).not.toBe(plan[i - 1].lineKey);
    }
  });

  test('the plan is frozen and honours a custom count', () => {
    const plan = planLuckyCakeMornings(new Date(2031, 0, 20, 12, 0), 3);
    expect(plan).toHaveLength(3);
    expect(Object.isFrozen(plan)).toBe(true);
    expect(Object.isFrozen(plan[0])).toBe(true);
    expect(planLuckyCakeMornings(new Date(2031, 0, 20), -2)).toHaveLength(0);
  });
});

describe('luckyCakeTodayId', () => {
  test('is the local date of now, before and after 08:00', () => {
    expect(luckyCakeTodayId(new Date(2031, 0, 5, 6, 0))).toBe('lucky-cake-2031-01-05');
    expect(luckyCakeTodayId(new Date(2031, 0, 5, 23, 59))).toBe('lucky-cake-2031-01-05');
  });

  test("matches the id the plan gives that morning", () => {
    const early = new Date(2031, 0, 5, 7, 0);
    expect(planLuckyCakeMornings(early)[0].id).toBe(luckyCakeTodayId(early));
  });
});

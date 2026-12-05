import * as Notifications from 'expo-notifications';
import { IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { StringKey } from '@/i18n';
import { LUCKY_CAKE_DAYS_AHEAD } from '../luckyCakePlan';
import {
  LUCKY_CAKE_CHANNEL_ID,
  luckyCakeTexts,
  readLuckyCakePermission,
  requestLuckyCakePermission,
  syncLuckyCake,
  type LuckyCakeTexts,
} from '../luckyCakeNotifications';

jest.mock('expo-notifications', () => ({
  IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  setNotificationHandler: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([])),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn((request: { identifier: string }) => Promise.resolve(request.identifier)),
}));

const mocked = jest.mocked(Notifications);

const GRANTED = { granted: true, canAskAgain: true, status: 'granted' };
const ASKABLE = { granted: false, canAskAgain: true, status: 'undetermined' };
const BLOCKED = { granted: false, canAskAgain: false, status: 'denied' };

const permissions = (status: object) =>
  mocked.getPermissionsAsync.mockResolvedValue(status as Notifications.NotificationPermissionsStatus);

const scheduled = (...ids: string[]) =>
  mocked.getAllScheduledNotificationsAsync.mockResolvedValue(
    ids.map((identifier) => ({ identifier }) as Notifications.NotificationRequest),
  );

const texts: LuckyCakeTexts = luckyCakeTexts({ tf: (key: StringKey) => `[${key}]` });

const MORNING = new Date(2031, 4, 9, 6, 30);
const originalOs = Platform.OS;
const setOs = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

beforeEach(() => {
  jest.clearAllMocks();
  setOs('android');
  scheduled();
  permissions(GRANTED);
});

afterAll(() => setOs(originalOs));

describe('luckyCakeTexts', () => {
  test('takes every text from i18n', () => {
    expect(texts.title).toBe('[lucky_cake_title]');
    expect(texts.channelName).toBe('[lucky_cake_channel_name]');
    expect(texts.line('lucky_cake_line_07')).toBe('[lucky_cake_line_07]');
  });
});

describe('permission', () => {
  test('reads granted, askable and blocked', async () => {
    permissions(GRANTED);
    await expect(readLuckyCakePermission()).resolves.toBe('granted');
    permissions(ASKABLE);
    await expect(readLuckyCakePermission()).resolves.toBe('askable');
    permissions(BLOCKED);
    await expect(readLuckyCakePermission()).resolves.toBe('blocked');
  });

  test('provisional iOS permission counts as allowed', async () => {
    setOs('ios');
    permissions({ ...BLOCKED, ios: { status: IosAuthorizationStatus.PROVISIONAL } });
    await expect(readLuckyCakePermission()).resolves.toBe('granted');
  });

  test('creates the Android channel before asking, then asks once', async () => {
    permissions(ASKABLE);
    mocked.requestPermissionsAsync.mockResolvedValue(GRANTED as Notifications.NotificationPermissionsStatus);

    await expect(requestLuckyCakePermission(texts)).resolves.toBe('granted');

    expect(mocked.setNotificationChannelAsync).toHaveBeenCalledWith(
      LUCKY_CAKE_CHANNEL_ID,
      expect.objectContaining({ name: '[lucky_cake_channel_name]' }),
    );
    const channelOrder = mocked.setNotificationChannelAsync.mock.invocationCallOrder[0];
    expect(channelOrder).toBeLessThan(mocked.requestPermissionsAsync.mock.invocationCallOrder[0]);
    expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('a refusal is reported and kept', async () => {
    permissions(ASKABLE);
    mocked.requestPermissionsAsync.mockResolvedValue(BLOCKED as Notifications.NotificationPermissionsStatus);
    await expect(requestLuckyCakePermission(texts)).resolves.toBe('blocked');
  });

  test('never prompts when already granted or blocked for good', async () => {
    permissions(GRANTED);
    await expect(requestLuckyCakePermission(texts)).resolves.toBe('granted');
    permissions(BLOCKED);
    await expect(requestLuckyCakePermission(texts)).resolves.toBe('blocked');
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('syncLuckyCake', () => {
  test('books one notification per morning at 08:00 with the day line', async () => {
    await expect(syncLuckyCake({ enabled: true, texts, now: MORNING })).resolves.toBe(LUCKY_CAKE_DAYS_AHEAD);

    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(LUCKY_CAKE_DAYS_AHEAD);
    const first = mocked.scheduleNotificationAsync.mock.calls[0][0];
    expect(first.identifier).toBe('lucky-cake-2031-05-09');
    expect(first.content.title).toBe('[lucky_cake_title]');
    expect(first.content.body).toMatch(/^\[lucky_cake_line_\d\d\]$/);
    expect(first.trigger).toEqual({
      type: 'date',
      date: new Date(2031, 4, 9, 8, 0, 0, 0),
      channelId: LUCKY_CAKE_CHANNEL_ID,
    });
    const second = mocked.scheduleNotificationAsync.mock.calls[1][0];
    expect(second.content.body).not.toBe(first.content.body);
  });

  test('replaces only its own notifications', async () => {
    scheduled('lucky-cake-2031-05-01', 'lucky-cake-2031-05-02', 'someone-else');

    await syncLuckyCake({ enabled: true, texts, now: MORNING });

    const cancelled = mocked.cancelScheduledNotificationAsync.mock.calls.map(([id]) => id);
    expect(cancelled).toEqual(['lucky-cake-2031-05-01', 'lucky-cake-2031-05-02']);
  });

  test('turning it off clears the booked mornings and books nothing', async () => {
    scheduled('lucky-cake-2031-05-10');

    await expect(syncLuckyCake({ enabled: false, texts, now: MORNING })).resolves.toBe(0);

    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('lucky-cake-2031-05-10');
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mocked.getPermissionsAsync).not.toHaveBeenCalled();
  });

  test('without permission it books nothing and never prompts', async () => {
    permissions(ASKABLE);

    await expect(syncLuckyCake({ enabled: true, texts, now: MORNING })).resolves.toBe(0);

    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  test('syncs run one after another', async () => {
    const order: string[] = [];
    mocked.scheduleNotificationAsync.mockImplementation(async () => {
      order.push('book');
      return '';
    });
    mocked.getAllScheduledNotificationsAsync.mockImplementation(async () => {
      order.push('list');
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push('listed');
      return [];
    });

    const first = syncLuckyCake({ enabled: true, texts, now: MORNING });
    const second = syncLuckyCake({ enabled: false, texts, now: MORNING });

    await expect(first).resolves.toBe(LUCKY_CAKE_DAYS_AHEAD);
    await expect(second).resolves.toBe(0);
    expect(order).toEqual([...Array(LUCKY_CAKE_DAYS_AHEAD).fill('book'), 'list', 'listed', 'list', 'listed']);
  });

  test('a failed booking keeps the old mornings and does not block the next sync', async () => {
    scheduled('lucky-cake-2031-05-10');
    mocked.scheduleNotificationAsync.mockRejectedValueOnce(new Error('scheduler down'));

    const failing = syncLuckyCake({ enabled: true, texts, now: MORNING });
    const next = syncLuckyCake({ enabled: false, texts, now: MORNING });

    await expect(failing).rejects.toThrow('scheduler down');
    expect(mocked.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    await expect(next).resolves.toBe(0);
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('lucky-cake-2031-05-10');
  });

  test('does nothing on web', async () => {
    setOs('web');

    await expect(syncLuckyCake({ enabled: true, texts, now: MORNING })).resolves.toBe(0);
    await expect(readLuckyCakePermission()).resolves.toBe('blocked');

    expect(mocked.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { LUCKY_CAKE_ACTION_OPEN } from '../luckyCakeNotifications';
import { luckyCakeTapOf, useLuckyCakeOpen } from '../useLuckyCakeOpen';

jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('../luckyCakeNotifications', () => ({ LUCKY_CAKE_ACTION_OPEN: 'lucky-cake-open' }));

const mocked = jest.mocked(Notifications);
const TAP = 'expo.modules.notifications.actions.DEFAULT';
const MAY_9 = { year: 2031, month: 5, day: 9 };

function response(
  overrides: { identifier?: string; action?: string; url?: unknown; date?: number } = {},
): Notifications.NotificationResponse {
  const { identifier = 'lucky-cake-2031-05-09', action = TAP, url = '/lucky-cake/2031-05-09', date = 1 } = overrides;
  return {
    actionIdentifier: action,
    notification: { date, request: { identifier, content: { data: { url } } } },
  } as unknown as Notifications.NotificationResponse;
}

/** The listener the hook registered, to deliver taps while the app runs. */
const deliver = (tap: Notifications.NotificationResponse) =>
  act(() => {
    const listener = mocked.addNotificationResponseReceivedListener.mock.calls.at(-1)![0];
    listener(tap);
  });

const originalOs = Platform.OS;
const setOs = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

beforeEach(() => {
  jest.clearAllMocks();
  setOs('android');
  mocked.getLastNotificationResponse.mockReturnValue(null);
});

afterAll(() => setOs(originalOs));

describe('luckyCakeTapOf', () => {
  test('a tap on the notification or on "See the tip" asks for that day', () => {
    expect(luckyCakeTapOf(response())).toEqual(
      expect.objectContaining({ identifier: 'lucky-cake-2031-05-09', day: MAY_9 }),
    );
    expect(luckyCakeTapOf(response({ action: LUCKY_CAKE_ACTION_OPEN }))?.day).toEqual(MAY_9);
  });

  test('ignores other actions, other notifications and links that are not a lucky cake day', () => {
    expect(luckyCakeTapOf(null)).toBeNull();
    expect(luckyCakeTapOf(response({ action: 'com.apple.UNNotificationDismissActionIdentifier' }))).toBeNull();
    expect(luckyCakeTapOf(response({ identifier: 'reminder-1' }))).toBeNull();
    expect(luckyCakeTapOf(response({ url: '/me/privacy' }))).toBeNull();
    expect(luckyCakeTapOf(response({ url: null }))).toBeNull();
  });

  test('the same notification tapped twice is two taps', () => {
    expect(luckyCakeTapOf(response({ date: 1 }))!.key).not.toBe(luckyCakeTapOf(response({ date: 2 }))!.key);
  });
});

describe('useLuckyCakeOpen', () => {
  test('the tap that started the app opens its page once the main app is on screen, once', async () => {
    mocked.getLastNotificationResponse.mockReturnValue(response({ action: LUCKY_CAKE_ACTION_OPEN }));
    const open = jest.fn();
    const hook = await renderHook(({ active }: { active: boolean }) => useLuckyCakeOpen(active, open), {
      initialProps: { active: false },
    });
    expect(open).not.toHaveBeenCalled();

    await hook.rerender({ active: true });

    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(MAY_9);
    expect(mocked.clearLastNotificationResponse).toHaveBeenCalled();
    expect(mocked.dismissNotificationAsync).toHaveBeenCalledWith('lucky-cake-2031-05-09');

    await hook.rerender({ active: false });
    await hook.rerender({ active: true });
    expect(open).toHaveBeenCalledTimes(1);
  });

  test('a tap while the app runs opens that day; the same tap delivered again does not', async () => {
    const open = jest.fn();
    await renderHook(() => useLuckyCakeOpen(true, open));

    await deliver(response({ identifier: 'lucky-cake-2031-05-10', url: '/lucky-cake/2031-05-10' }));
    expect(open).toHaveBeenLastCalledWith({ year: 2031, month: 5, day: 10 });

    await deliver(response({ identifier: 'lucky-cake-2031-05-10', url: '/lucky-cake/2031-05-10' }));
    expect(open).toHaveBeenCalledTimes(1);

    await deliver(response({ identifier: 'other', url: '/lucky-cake/2031-05-11' }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  test('stops listening when unmounted, and does nothing on web', async () => {
    const hook = await renderHook(() => useLuckyCakeOpen(true, jest.fn()));
    const subscription = mocked.addNotificationResponseReceivedListener.mock.results[0]!.value as { remove: jest.Mock };
    await hook.unmount();
    expect(subscription.remove).toHaveBeenCalled();

    jest.clearAllMocks();
    setOs('web');
    await renderHook(() => useLuckyCakeOpen(true, jest.fn()));
    expect(mocked.getLastNotificationResponse).not.toHaveBeenCalled();
    expect(mocked.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
  });
});

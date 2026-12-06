import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { readLuckyCakePermission, requestLuckyCakePermission, syncLuckyCake } from '../luckyCakeNotifications';
import { LUCKY_CAKE_FIRST_ASK_DELAY_MS, useLuckyCakeFirstAsk, type LuckyCakeFirstAsk } from '../useLuckyCake';

jest.mock('../luckyCakeNotifications', () => ({
  configureLuckyCakeHandler: jest.fn(),
  luckyCakeTexts: jest.fn(() => ({})),
  readLuckyCakePermission: jest.fn(),
  requestLuckyCakePermission: jest.fn(),
  syncLuckyCake: jest.fn(() => Promise.resolve(0)),
}));

const read = jest.mocked(readLuckyCakePermission);
const request = jest.mocked(requestLuckyCakePermission);
const sync = jest.mocked(syncLuckyCake);

const setAppState = (state: string) =>
  Object.defineProperty(AppState, 'currentState', { value: state, configurable: true, writable: true });

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  setAppState('active');
  read.mockResolvedValue('askable');
  request.mockResolvedValue('granted');
});

afterEach(() => jest.useRealTimers());

async function mount(overrides: Partial<LuckyCakeFirstAsk> = {}) {
  const save = jest.fn();
  const busy = jest.fn(() => false);
  const props: LuckyCakeFirstAsk = { active: true, enabled: true, save, busy, ...overrides };
  const hook = await renderHook((p: LuckyCakeFirstAsk) => useLuckyCakeFirstAsk(p), { initialProps: props });
  return { save, busy, hook, props };
}

const wait = (ms: number = LUCKY_CAKE_FIRST_ASK_DELAY_MS) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

describe('useLuckyCakeFirstAsk', () => {
  test('asks once, without the exact-alarm page, and books the mornings after a grant', async () => {
    const { save, hook, props } = await mount();
    await wait(LUCKY_CAKE_FIRST_ASK_DELAY_MS - 1);
    expect(request).not.toHaveBeenCalled();

    await wait(1);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]![1]).toEqual({ exactAlarms: false });
    expect(sync).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }));
    expect(save).not.toHaveBeenCalled();

    await hook.rerender({ ...props, active: false });
    await hook.rerender({ ...props });
    await wait();
    expect(request).toHaveBeenCalledTimes(1);
  });

  test('a refusal turns the lucky cake off', async () => {
    request.mockResolvedValue('blocked');
    const { save } = await mount();
    await wait();
    expect(save).toHaveBeenCalledWith(false);
    expect(sync).not.toHaveBeenCalled();
  });

  test('asks nothing when already allowed or refused for good', async () => {
    for (const permission of ['granted', 'blocked'] as const) {
      read.mockResolvedValue(permission);
      const { save, hook } = await mount();
      await wait();
      expect(save).not.toHaveBeenCalled();
      await hook.unmount();
    }
    expect(request).not.toHaveBeenCalled();
  });

  test('waits for the main app, the setting and the foreground', async () => {
    await mount({ active: false });
    await mount({ enabled: false });
    await wait();
    expect(read).not.toHaveBeenCalled();

    setAppState('background');
    await mount();
    await wait();
    expect(read).not.toHaveBeenCalled();
    setAppState('active');
    await wait();
    expect(request).toHaveBeenCalledTimes(1);
  });

  test('waits while a full-screen ad holds the screen', async () => {
    let adOnScreen = true;
    await mount({ busy: () => adOnScreen });
    await wait();
    await wait();
    expect(read).not.toHaveBeenCalled();

    adOnScreen = false;
    await wait();
    expect(request).toHaveBeenCalledTimes(1);
  });
});

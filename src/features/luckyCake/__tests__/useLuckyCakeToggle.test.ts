import { act, renderHook } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { readLuckyCakePermission, requestLuckyCakePermission } from '../luckyCakeNotifications';
import { useLuckyCakeToggle } from '../useLuckyCake';

jest.mock('../luckyCakeNotifications', () => ({
  configureLuckyCakeHandler: jest.fn(),
  luckyCakeTexts: jest.fn(() => ({})),
  readLuckyCakePermission: jest.fn(),
  requestLuckyCakePermission: jest.fn(),
  syncLuckyCake: jest.fn(() => Promise.resolve(0)),
}));

const read = jest.mocked(readLuckyCakePermission);
const request = jest.mocked(requestLuckyCakePermission);
let openSettings: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
});

async function toggle(enabled: boolean, permission: 'granted' | 'askable' | 'blocked') {
  read.mockResolvedValue(permission);
  const save = jest.fn();
  const hook = await renderHook(() => useLuckyCakeToggle(enabled, save));
  await act(async () => undefined);
  return { save, hook };
}

describe('useLuckyCakeToggle', () => {
  test('shows on only while wanted and allowed', async () => {
    expect((await toggle(true, 'granted')).hook.result.current).toMatchObject({ on: true, blocked: false });
    expect((await toggle(true, 'blocked')).hook.result.current).toMatchObject({ on: false, blocked: true });
    expect((await toggle(false, 'granted')).hook.result.current.on).toBe(false);
  });

  test('turning on asks once and saves only when allowed', async () => {
    const { save, hook } = await toggle(false, 'askable');
    request.mockResolvedValue('granted');

    await act(async () => hook.result.current.onChange(true));

    expect(request).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(true);
    expect(openSettings).not.toHaveBeenCalled();
  });

  test('a refusal saves nothing and leaves the switch off', async () => {
    const { save, hook } = await toggle(false, 'askable');
    request.mockResolvedValue('blocked');

    await act(async () => hook.result.current.onChange(true));

    expect(save).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({ on: false, blocked: true });
  });

  test('when refused for good it opens settings instead of prompting', async () => {
    const { save, hook } = await toggle(false, 'blocked');

    await act(async () => hook.result.current.onChange(true));

    expect(request).not.toHaveBeenCalled();
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(true);
    expect(hook.result.current.on).toBe(false);
  });

  test('decides on a fresh answer, not the one read earlier', async () => {
    const { hook } = await toggle(false, 'askable');
    read.mockResolvedValue('blocked');

    await act(async () => hook.result.current.onChange(true));

    expect(request).not.toHaveBeenCalled();
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  test('turning off saves off without touching the permission', async () => {
    const { save, hook } = await toggle(true, 'granted');

    await act(async () => hook.result.current.onChange(false));

    expect(save).toHaveBeenCalledWith(false);
    expect(request).not.toHaveBeenCalled();
    expect(openSettings).not.toHaveBeenCalled();
  });
});

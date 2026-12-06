import { act, renderHook } from '@testing-library/react-native';
import * as Network from 'expo-network';
import { AppState } from 'react-native';

import { OFFLINE_GRACE_MS } from '../networkStatus';
import { useOffline } from '../useOffline';

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
  addNetworkStateListener: jest.fn(),
}));

type Listener = (state: Network.NetworkState) => void;

const getState = jest.mocked(Network.getNetworkStateAsync);
const addListener = jest.mocked(Network.addNetworkStateListener);
const OFFLINE: Network.NetworkState = { isConnected: false, isInternetReachable: false };
const ONLINE: Network.NetworkState = { isConnected: true, isInternetReachable: true };

let emit: Listener = () => undefined;
let onAppState: (state: string) => void = () => undefined;
let removeNetwork: jest.Mock;
let removeAppState: jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  removeNetwork = jest.fn();
  removeAppState = jest.fn();
  addListener.mockImplementation((listener: Listener) => {
    emit = listener;
    return { remove: removeNetwork } as unknown as ReturnType<typeof Network.addNetworkStateListener>;
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    onAppState = listener as (state: string) => void;
    return { remove: removeAppState } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
  getState.mockResolvedValue(ONLINE);
});

afterEach(() => {
  jest.useRealTimers();
});

async function mount(active = true) {
  const hook = await renderHook(({ on }: { on: boolean }) => useOffline(on), { initialProps: { on: active } });
  await act(async () => undefined);
  return hook;
}

describe('useOffline', () => {
  test('goes offline only after the grace period', async () => {
    const hook = await mount();
    await act(async () => emit(OFFLINE));
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS - 1));
    expect(hook.result.current.offline).toBe(false);
    await act(async () => jest.advanceTimersByTime(1));
    expect(hook.result.current.offline).toBe(true);
  });

  test('a short blip never shows the dialog', async () => {
    const hook = await mount();
    await act(async () => emit(OFFLINE));
    await act(async () => emit(ONLINE));
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS * 2));
    expect(hook.result.current.offline).toBe(false);
  });

  test('closes the moment the network is back', async () => {
    const hook = await mount();
    await act(async () => emit(OFFLINE));
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    expect(hook.result.current.offline).toBe(true);
    await act(async () => emit(ONLINE));
    expect(hook.result.current.offline).toBe(false);
  });

  test('reads the network again when the app returns to the front', async () => {
    await mount();
    expect(getState).toHaveBeenCalledTimes(1);
    await act(async () => onAppState('background'));
    expect(getState).toHaveBeenCalledTimes(1);
    await act(async () => onAppState('active'));
    expect(getState).toHaveBeenCalledTimes(2);
  });

  test('Try again reads the network and closes when online', async () => {
    getState.mockResolvedValue(OFFLINE);
    const hook = await mount();
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    expect(hook.result.current.offline).toBe(true);
    getState.mockResolvedValue(ONLINE);
    await act(async () => hook.result.current.recheck());
    expect(hook.result.current.offline).toBe(false);
  });

  test('does nothing while inactive and cleans up when turned off', async () => {
    const hook = await mount(false);
    expect(addListener).not.toHaveBeenCalled();
    expect(getState).not.toHaveBeenCalled();
    await act(async () => hook.rerender({ on: true }));
    expect(addListener).toHaveBeenCalledTimes(1);
    await act(async () => hook.rerender({ on: false }));
    expect(removeNetwork).toHaveBeenCalledTimes(1);
    expect(removeAppState).toHaveBeenCalledTimes(1);
    expect(hook.result.current.offline).toBe(false);
  });

  test('a failed read leaves the app usable', async () => {
    getState.mockRejectedValue(new Error('no module'));
    const hook = await mount();
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    expect(hook.result.current.offline).toBe(false);
  });
});

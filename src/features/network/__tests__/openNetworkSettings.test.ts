import { Linking, Platform } from 'react-native';

import { notifyLeavingApp } from '@/core/ui';

import { ANDROID_NETWORK_SETTINGS, openNetworkSettings } from '../openNetworkSettings';

jest.mock('@/core/ui', () => ({ notifyLeavingApp: jest.fn() }));

const leaving = jest.mocked(notifyLeavingApp);
const originalOs = Platform.OS;
let sendIntent: jest.SpyInstance;
let openSettings: jest.SpyInstance;

function setOs(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

beforeEach(() => {
  jest.clearAllMocks();
  sendIntent = jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined);
  openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  setOs('android');
});

afterAll(() => setOs(originalOs));

describe('openNetworkSettings', () => {
  test('Android opens the Internet panel first and skips the app-open ad', async () => {
    await expect(openNetworkSettings()).resolves.toBe(true);
    expect(leaving).toHaveBeenCalledTimes(1);
    expect(sendIntent).toHaveBeenCalledTimes(1);
    expect(sendIntent).toHaveBeenCalledWith(ANDROID_NETWORK_SETTINGS[0]);
    expect(openSettings).not.toHaveBeenCalled();
  });

  test('falls back to Wi-Fi settings when the panel is missing', async () => {
    sendIntent.mockRejectedValueOnce(new Error('no panel'));
    await expect(openNetworkSettings()).resolves.toBe(true);
    expect(sendIntent.mock.calls.map((call) => call[0])).toEqual(ANDROID_NETWORK_SETTINGS.slice(0, 2));
  });

  test('ends at the app settings when no network screen opens', async () => {
    sendIntent.mockRejectedValue(new Error('none'));
    await expect(openNetworkSettings()).resolves.toBe(true);
    expect(sendIntent).toHaveBeenCalledTimes(ANDROID_NETWORK_SETTINGS.length);
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  test('iOS opens the app settings', async () => {
    setOs('ios');
    await expect(openNetworkSettings()).resolves.toBe(true);
    expect(sendIntent).not.toHaveBeenCalled();
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  test('reports false when nothing opens', async () => {
    setOs('ios');
    openSettings.mockRejectedValue(new Error('none'));
    await expect(openNetworkSettings()).resolves.toBe(false);
  });
});

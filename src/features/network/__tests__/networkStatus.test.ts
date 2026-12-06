import { isOfflineState } from '../networkStatus';

describe('isOfflineState', () => {
  test('an unknown state counts as online', () => {
    expect(isOfflineState(null)).toBe(false);
    expect(isOfflineState(undefined)).toBe(false);
    expect(isOfflineState({})).toBe(false);
  });

  test('no connection or a connection without internet is offline', () => {
    expect(isOfflineState({ isConnected: false })).toBe(true);
    expect(isOfflineState({ isConnected: true, isInternetReachable: false })).toBe(true);
  });

  test('a working connection is online', () => {
    expect(isOfflineState({ isConnected: true, isInternetReachable: true })).toBe(false);
    expect(isOfflineState({ isConnected: true })).toBe(false);
  });
});

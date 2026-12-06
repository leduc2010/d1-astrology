import type { NetworkState } from 'expo-network';

/**
 * How long a lost connection must last before the app is blocked: switching Wi-Fi to mobile data,
 * or a network still being checked by the system, drops the connection for a moment.
 */
export const OFFLINE_GRACE_MS = 1500;

/**
 * Offline only when the system says so: no active network, or one the system found has no internet
 * (Android `NET_CAPABILITY_VALIDATED`, as Leansoft's `NetworkState`). An unknown answer is online,
 * so a phone that cannot tell never locks the owner out.
 */
export function isOfflineState(state: NetworkState | null | undefined): boolean {
  if (state === null || state === undefined) return false;
  return state.isConnected === false || state.isInternetReachable === false;
}

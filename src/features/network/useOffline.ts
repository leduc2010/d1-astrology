import * as Network from 'expo-network';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { isOfflineState, OFFLINE_GRACE_MS } from './networkStatus';

export type OfflineStatus = {
  /** True once the connection has been gone for [OFFLINE_GRACE_MS]. */
  readonly offline: boolean;
  /** Reads the network again now (the "Try again" button). */
  readonly recheck: () => void;
};

/**
 * Listens to the system's network callback (Leansoft `NetworkConnectionLiveData`): offline after
 * [OFFLINE_GRACE_MS] without a connection, online again the moment one is back. Also reads again
 * when the app returns to the front, since the owner usually comes back from Settings.
 */
export function useOffline(active: boolean): OfflineStatus {
  const [offline, setOffline] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback((state: Network.NetworkState) => {
    if (!isOfflineState(state)) {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
      setOffline(false);
      return;
    }
    if (timer.current !== null) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      setOffline(true);
    }, OFFLINE_GRACE_MS);
  }, []);

  const recheck = useCallback(() => {
    Network.getNetworkStateAsync()
      .then(apply)
      .catch(() => undefined);
  }, [apply]);

  useEffect(() => {
    if (!active) return;
    recheck();
    const network = Network.addNetworkStateListener(apply);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') recheck();
    });
    return () => {
      network.remove();
      appState.remove();
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [active, apply, recheck]);

  return { offline: active && offline, recheck };
}

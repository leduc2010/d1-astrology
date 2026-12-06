import { useCallback } from 'react';

import { NoNetworkDialog } from './NoNetworkDialog';
import { openNetworkSettings } from './openNetworkSettings';
import { useOffline } from './useOffline';

/**
 * App-wide: while there is no connection the app is covered by [NoNetworkDialog], which closes by
 * itself when the network is back. [active] is false during the splash (Leansoft checks after it).
 */
export function NoNetworkGate({ active }: { active: boolean }) {
  const { offline, recheck } = useOffline(active);
  const openSettings = useCallback(() => {
    void openNetworkSettings();
  }, []);
  return <NoNetworkDialog visible={offline} onOpenSettings={openSettings} onRetry={recheck} />;
}

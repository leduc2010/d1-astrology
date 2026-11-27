import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useAdManager, useInterThen as useSdkInterThen } from 'rn-ads';

import { goBack } from '../../navigation/routes';
import { AdPlacement } from '../model';
import { useResumedOnly } from './navigationGuard';
import { useAdPlacements } from './placements';

/** How long the "Loading ad" layer shows before an interstitial (Leansoft `showLoading`). */
export const AD_LOADING_MS = 800;

/** Leaving the app on purpose (a link, a share sheet): coming back is not a new visit. */
let leaveAppListener: (() => void) | null = null;

export function setLeaveAppListener(listener: (() => void) | null): void {
  leaveAppListener = listener;
}

export function notifyLeavingApp(): void {
  leaveAppListener?.();
}

/**
 * Back from a detail screen (a chart, a reading, a day), with the `inter_back` interstitial in
 * between once the gap since the last full-screen ad has passed (Leansoft flow: a preloaded ad
 * shows at once; otherwise the loading layer shows while one loads, up to `inter_timeout`), then
 * back. Also takes the Android back button.
 */
export function useAdBack(placement: AdPlacement = AdPlacement.INTER_BACK): () => void {
  const manager = useAdManager();
  const allowed = useAdPlacements().has(placement);

  useEffect(() => {
    if (manager && allowed) void manager.preloadInter(placement);
  }, [manager, allowed, placement]);

  const back = useResumedOnly(() => {
    if (!manager || !allowed) {
      goBack();
      return;
    }
    void manager
      .showInter(placement, { loadingMs: AD_LOADING_MS })
      .catch(() => false)
      .then(() => goBack());
  });

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => subscription.remove();
    }, [back]),
  );

  return back;
}

/** rn-ads `useInterThen` with the Ortus loading pause, gated by the app's placement set. */
export function useInterThen(placement: AdPlacement): (next: () => void) => void {
  return useSdkInterThen(placement, { loadingMs: AD_LOADING_MS });
}

/**
 * Opens a detail page through the `inter_open` interstitial (Leansoft `inter_list`): pass the
 * navigation call, get back a press handler that only runs while the screen is in front.
 */
export function useAdOpen<A extends unknown[]>(open: (...args: A) => void): (...args: A) => void {
  const interThen = useInterThen(AdPlacement.INTER_OPEN);
  return useResumedOnly((...args: A) => interThen(() => open(...args)));
}

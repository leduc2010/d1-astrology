import { Linking, Platform } from 'react-native';

import { notifyLeavingApp } from '@/core/ui';

/**
 * Android screens to try, best first: the Internet panel (Android 10+, Wi-Fi and mobile data on
 * one sheet), then Wi-Fi settings (what Leansoft apps open), then the wireless settings list.
 */
export const ANDROID_NETWORK_SETTINGS = Object.freeze([
  'android.settings.panel.action.INTERNET_CONNECTIVITY',
  'android.settings.WIFI_SETTINGS',
  'android.settings.WIRELESS_SETTINGS',
]);

/**
 * Opens the system screen where the owner turns on Wi-Fi or mobile data. iOS has no public link to
 * those, so it opens the app's own settings page (which lists mobile data for the app).
 * Resolves to whether any screen opened.
 */
export async function openNetworkSettings(): Promise<boolean> {
  // Coming back from Settings must not greet the owner with an app-open ad (Leansoft
  // `adDisableByClicked`).
  notifyLeavingApp();
  if (Platform.OS === 'android') {
    for (const action of ANDROID_NETWORK_SETTINGS) {
      try {
        await Linking.sendIntent(action);
        return true;
      } catch {
        // Not on this phone (the panel needs Android 10): try the next screen.
      }
    }
  }
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}

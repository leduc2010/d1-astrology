import { type Analytics, NoOpAnalytics } from './analytics';
import { type CrashReporter, NoOpCrashReporter } from './crashReporter';
import { firebaseTelemetry } from './firebase';
import { DefaultRemoteSettings, type RemoteSettings } from './remoteSettings';

/** Remote config, analytics and crash reports, behind interfaces so the app never calls a vendor SDK. */
export interface Telemetry {
  readonly remote: RemoteSettings;
  readonly analytics: Analytics;
  readonly crash: CrashReporter;
}

/**
 * The telemetry this build uses: Firebase Remote Config and Analytics where the native modules
 * are present, otherwise built-in defaults and no-ops (tests, web); the app works the same either
 * way. Crash reports have no vendor yet.
 */
export function createTelemetry(): Telemetry {
  const firebase = firebaseTelemetry(typeof __DEV__ !== 'undefined' && __DEV__);
  return Object.freeze({
    remote: firebase?.remote ?? new DefaultRemoteSettings(),
    analytics: firebase?.analytics ?? NoOpAnalytics,
    crash: NoOpCrashReporter,
  });
}

/**
 * Turns anonymous analytics and crash reports on. RN-only: they are always on (the owner chose no
 * switch for them); what they may carry is limited elsewhere, never birth details.
 */
export function enableTelemetry(telemetry: Telemetry): void {
  telemetry.analytics.setEnabled(true);
  telemetry.crash.setEnabled(true);
}

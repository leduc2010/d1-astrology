import { type Analytics, type AnalyticsEvent, SCREEN_VIEW } from './analytics';
import { REMOTE_DEFAULTS, type RemoteKey } from './remoteKeys';
import type { RemoteSettings } from './remoteSettings';
import { remoteValuesFrom, type RemoteValues } from './remoteValues';

type RemoteConfigModule = typeof import('@react-native-firebase/remote-config');
type AnalyticsModule = typeof import('@react-native-firebase/analytics');
type RemoteConfig = ReturnType<RemoteConfigModule['getRemoteConfig']>;
type FirebaseAnalyticsInstance = ReturnType<AnalyticsModule['getAnalytics']>;

/** Release builds fetch at most hourly; debug builds every time, so console edits show at once. */
const FETCH_INTERVAL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10_000;

/**
 * Firebase Remote Config behind [RemoteSettings]. In-app defaults are registered first, so a
 * first launch offline (or a failed fetch) behaves exactly like a build without Firebase; values
 * are always checked and clamped by `remoteValuesFrom`.
 */
export class FirebaseRemoteSettings implements RemoteSettings {
  private values: RemoteValues;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly sdk: RemoteConfigModule,
    private readonly config: RemoteConfig,
    fetchEveryTime: boolean,
  ) {
    config.defaultConfig = { ...REMOTE_DEFAULTS };
    config.settings = {
      minimumFetchIntervalMillis: fetchEveryTime ? 0 : FETCH_INTERVAL_MS,
      fetchTimeoutMillis: FETCH_TIMEOUT_MS,
    };
    this.values = this.read();
  }

  getValues(): RemoteValues {
    return this.values;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Fetches and activates; listeners hear about it only when new values took effect. */
  async refresh(): Promise<void> {
    let activated = false;
    try {
      activated = await this.sdk.fetchAndActivate(this.config);
    } catch {
      // Offline or throttled: keep the values already active.
    }
    if (!activated) return;
    this.values = this.read();
    for (const listener of this.listeners) listener();
  }

  private read(): RemoteValues {
    return remoteValuesFrom((key: RemoteKey) => {
      try {
        return this.sdk.getString(this.config, key);
      } catch {
        return '';
      }
    });
  }
}

/**
 * Firebase Analytics behind [Analytics]. Collection starts off (firebase.json) and follows the
 * owner's analytics consent; ad storage and ad personalisation signals stay off. Events carry
 * only what the app's typed events allow: screen names and ad revenue, never birth data.
 */
export class FirebaseAnalytics implements Analytics {
  private enabled = false;

  constructor(
    private readonly sdk: AnalyticsModule,
    private readonly analytics: FirebaseAnalyticsInstance,
  ) {}

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    void this.sdk
      .setConsent(this.analytics, {
        analytics_storage: enabled,
        ad_storage: false,
        ad_user_data: false,
        ad_personalization: false,
      })
      .catch(() => undefined);
    void this.sdk.setAnalyticsCollectionEnabled(this.analytics, enabled).catch(() => undefined);
  }

  log(event: AnalyticsEvent): void {
    if (!this.enabled) return;
    if (event.name === SCREEN_VIEW) {
      void this.sdk
        .logScreenView(this.analytics, { screen_name: event.screen, screen_class: event.screen })
        .catch(() => undefined);
      return;
    }
    const logEvent = this.sdk.logEvent as unknown as (
      analytics: FirebaseAnalyticsInstance,
      name: string,
      params?: Record<string, string | number>,
    ) => Promise<void>;
    void logEvent(this.analytics, event.name, { ...event.params }).catch(() => undefined);
  }
}

/** Firebase remote config and analytics, or null where the native modules are missing. */
export function firebaseTelemetry(fetchEveryTime: boolean): { remote: RemoteSettings; analytics: Analytics } | null {
  try {
    /* eslint-disable @typescript-eslint/no-require-imports -- loaded lazily: builds without Firebase still start */
    const remoteConfig = require('@react-native-firebase/remote-config') as RemoteConfigModule;
    const analytics = require('@react-native-firebase/analytics') as AnalyticsModule;
    /* eslint-enable @typescript-eslint/no-require-imports */
    return {
      remote: new FirebaseRemoteSettings(remoteConfig, remoteConfig.getRemoteConfig(), fetchEveryTime),
      analytics: new FirebaseAnalytics(analytics, analytics.getAnalytics()),
    };
  } catch {
    return null;
  }
}

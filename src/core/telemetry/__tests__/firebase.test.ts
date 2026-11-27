import { FirebaseAnalytics, FirebaseRemoteSettings } from '../firebase';
import { adImpressionEvent, screenViewEvent } from '../analytics';
import { AD_PLACEMENTS } from '../../model';
import { parseUnitIds } from 'rn-ads';
import { REMOTE_DEFAULTS, RemoteKeys } from '../remoteKeys';
import { remoteValuesFrom } from '../remoteValues';

type Config = { defaultConfig?: unknown; settings?: unknown };

/** A Remote Config module whose fetch activates [next] once. */
function fakeRemoteConfig(active: Record<string, string>) {
  let next: Record<string, string> | null = null;
  const sdk = {
    getString: (_config: Config, key: string) => active[key] ?? '',
    fetchAndActivate: jest.fn(async () => {
      if (next === null) return false;
      Object.assign(active, next);
      next = null;
      return true;
    }),
  };
  return { sdk, publish: (values: Record<string, string>) => (next = values) };
}

describe('FirebaseRemoteSettings', () => {
  test('registers the in-app defaults and short fetch intervals in debug', () => {
    const { sdk } = fakeRemoteConfig({});
    const config: Config = {};
    new FirebaseRemoteSettings(sdk as never, config as never, true);
    expect(config.defaultConfig).toEqual(REMOTE_DEFAULTS);
    expect(config.settings).toEqual({ minimumFetchIntervalMillis: 0, fetchTimeoutMillis: 10_000 });
  });

  test('reads active values through the same checks as the defaults', () => {
    const { sdk } = fakeRemoteConfig({ ask_free_per_day: '999', ai_online_enabled: 'false', inter_intervals: '30' });
    const remote = new FirebaseRemoteSettings(sdk as never, {} as never, false);
    const values = remote.getValues();
    // Clamped like any remote value.
    expect(values.askLimits.freePerDay).toBe(20);
    expect(values.aiOnlineEnabled).toBe(false);
    expect(values.ads.timing.interIntervalMs).toBe(30_000);
  });

  test('tells listeners only when a fetch activated new values', async () => {
    const { sdk, publish } = fakeRemoteConfig({});
    const remote = new FirebaseRemoteSettings(sdk as never, {} as never, false);
    const listener = jest.fn();
    remote.subscribe(listener);
    await remote.refresh();
    expect(listener).not.toHaveBeenCalled();
    publish({ ads_enabled: 'false' });
    await remote.refresh();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(remote.getValues().ads.enabled.size).toBe(0);
  });

  test('a failed fetch keeps the active values', async () => {
    const { sdk } = fakeRemoteConfig({});
    sdk.fetchAndActivate.mockRejectedValueOnce(new Error('offline'));
    const remote = new FirebaseRemoteSettings(sdk as never, {} as never, false);
    const before = remote.getValues();
    await remote.refresh();
    expect(remote.getValues()).toBe(before);
  });
});

describe('remote ad timing and kill switch defaults', () => {
  test('are calm by default and keep Ask AI online', () => {
    const values = remoteValuesFrom(() => '');
    expect(values.ads.timing).toEqual({
      interIntervalMs: 20_000,
      interTimeoutMs: 10_000,
      rewardTimeoutMs: 30_000,
      appOpenTimeoutMs: 15_000,
      nativeTimeoutMs: 15_000,
      nativeReloadMs: 0,
      collapReloadMs: 30_000,
      alwaysPreloadNative: { native_media_today: 1, native_collap_chart: 1, native_collap_reading: 1 },
      resumeMinBackgroundMs: 30_000,
    });
    expect(values.aiOnlineEnabled).toBe(true);
  });
});

describe('FirebaseAnalytics', () => {
  function fakeAnalytics() {
    return {
      setConsent: jest.fn(() => Promise.resolve()),
      setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
      logScreenView: jest.fn(() => Promise.resolve()),
      logEvent: jest.fn(() => Promise.resolve()),
    };
  }

  test('sends nothing until the owner consents', () => {
    const sdk = fakeAnalytics();
    const analytics = new FirebaseAnalytics(sdk as never, {} as never);
    analytics.log(screenViewEvent('today'));
    expect(sdk.logScreenView).not.toHaveBeenCalled();
  });

  test('consent turns collection on, never the ad signals', () => {
    const sdk = fakeAnalytics();
    const analytics = new FirebaseAnalytics(sdk as never, {} as never);
    analytics.setEnabled(true);
    expect(sdk.setAnalyticsCollectionEnabled).toHaveBeenCalledWith({}, true);
    expect(sdk.setConsent).toHaveBeenCalledWith({}, {
      analytics_storage: true,
      ad_storage: false,
      ad_user_data: false,
      ad_personalization: false,
    });
    analytics.log(screenViewEvent('today'));
    analytics.log(adImpressionEvent({ placement: 'native_media_day', format: 'native', value: 0.001, currency: 'USD' }));
    expect(sdk.logScreenView).toHaveBeenCalledWith({}, { screen_name: 'today', screen_class: 'today' });
    expect(sdk.logEvent).toHaveBeenCalledWith({}, 'ad_impression', {
      ad_platform: 'admob',
      ad_format: 'native',
      ad_unit_name: 'native_media_day',
      value: 0.001,
      currency: 'USD',
    });
    analytics.setEnabled(false);
    analytics.log(screenViewEvent('me'));
    expect(sdk.logScreenView).toHaveBeenCalledTimes(1);
  });
});

describe('firebase/remoteconfig.template.json', () => {
  test('has every in-app key with the same default (real ad unit IDs live only in the template)', () => {
    const template = require('../../../../firebase/remoteconfig.template.json') as {
      parameterGroups: Record<string, { parameters: Record<string, { defaultValue: { value: string } }> }>;
    };
    const published: Record<string, string> = {};
    for (const group of Object.values(template.parameterGroups)) {
      for (const [key, parameter] of Object.entries(group.parameters)) published[key] = parameter.defaultValue.value;
    }
    const { [RemoteKeys.AD_UNIT_ID_PLACEMENT]: unitIds, ...rest } = published;
    const { [RemoteKeys.AD_UNIT_ID_PLACEMENT]: inAppUnitIds, ...inAppRest } = REMOTE_DEFAULTS;
    expect(rest).toEqual(inAppRest);
    // The app ships no unit IDs; the template carries the real ones, each valid and placed.
    expect(inAppUnitIds).toBe('{}');
    const parsed = JSON.parse(unitIds) as Record<string, string>;
    for (const [placement, list] of Object.entries(parsed)) {
      expect(AD_PLACEMENTS).toContain(placement);
      expect(parseUnitIds(list).length).toBe(list.split(',').length);
    }
  });
});

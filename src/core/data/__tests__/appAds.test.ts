import { AdManager, type AdNetwork, type FullScreenAd } from 'rn-ads';

import { AD_PLACEMENTS, AdPlacement } from '../../model';
import { remoteValuesFrom } from '../../telemetry';
import { appAdsConfig, createAppAds, PlacementRewardedAds } from '../ads/appAds';

const A = 'ca-app-pub-1111111111111111/1111111111';
const B = 'ca-app-pub-2222222222222222/2222222222';
const TEST = { native: 'test-native', rewarded: 'test-rewarded', interstitial: 'test-inter', app_open: 'test-open' };

const remote = (values: Record<string, string>) => remoteValuesFrom((key) => values[key] ?? '').ads;

describe('appAdsConfig', () => {
  test('release builds use the remote unit IDs, in order', () => {
    const cfg = appAdsConfig(remote({ ad_unit_id_placement: JSON.stringify({ reward_chat: `${A},${B}`, native_media_calendar: 'nope' }) }), false, TEST);
    expect(cfg.placements[AdPlacement.REWARD_CHAT]).toEqual({ enabled: true, unitIds: [A, B] });
    expect(cfg.placements[AdPlacement.NATIVE_MEDIA_CALENDAR]).toEqual({ enabled: true, unitIds: [] });
  });

  test('debug builds load only the test unit of each format', () => {
    const cfg = appAdsConfig(remote({ ad_unit_id_placement: JSON.stringify({ reward_chat: A }) }), true, TEST);
    expect(cfg.placements[AdPlacement.REWARD_CHAT].unitIds).toEqual(['test-rewarded']);
    expect(cfg.placements[AdPlacement.NATIVE_MEDIA_CALENDAR].unitIds).toEqual(['test-native']);
  });

  test('the master switch and placement switches carry over', () => {
    const off = appAdsConfig(remote({ ads_enabled: 'false' }), true, TEST);
    for (const placement of AD_PLACEMENTS) expect(off.placements[placement].enabled).toBe(false);
    const one = appAdsConfig(remote({ ad_enable_placement: '{"native_media_calendar":true}' }), true, TEST);
    expect(one.placements[AdPlacement.NATIVE_MEDIA_CALENDAR].enabled).toBe(true);
    expect(one.placements[AdPlacement.REWARD_CHAT].enabled).toBe(false);
  });
});

describe('PlacementRewardedAds', () => {
  test('earns through the manager and preloads the next ad', async () => {
    let loads = 0;
    const network: AdNetwork = {
      start: () => Promise.resolve(true),
      loadNative: () => Promise.reject(new Error('unused')),
      loadFullScreen: (_format, unitId) => {
        loads += 1;
        const ad: FullScreenAd = { unitId, show: () => Promise.resolve({ shown: true, earned: true }), destroy: () => undefined };
        return Promise.resolve(ad);
      },
    };
    const { manager } = createAppAds(network);
    manager.setConfig(appAdsConfig(remote({}), true, TEST));
    await manager.start();
    const rewarded = new PlacementRewardedAds(manager, AdPlacement.REWARD_CHAT);
    await expect(rewarded.show()).resolves.toBe(true);
    await Promise.resolve();
    expect(loads).toBe(2);
  });

  test('earns nothing without consent', async () => {
    const manager = new AdManager({
      start: () => Promise.resolve(false),
      loadNative: () => Promise.reject(new Error('unused')),
      loadFullScreen: () => Promise.reject(new Error('unused')),
    });
    manager.setConfig(appAdsConfig(remote({}), true, TEST));
    await manager.start();
    await expect(new PlacementRewardedAds(manager, AdPlacement.REWARD_CHAT).show()).resolves.toBe(false);
  });
});

describe('placements', () => {
  test('every placement is named <format>_… and maps to its format', () => {
    const { adFormatOf } = jest.requireActual('../../model') as typeof import('../../model');
    for (const placement of AD_PLACEMENTS) {
      const format = adFormatOf(placement);
      const prefix = { native: 'native_', rewarded: 'reward_', interstitial: 'inter_', app_open: 'aoa_' }[format];
      expect(placement.startsWith(prefix)).toBe(true);
    }
    expect(AD_PLACEMENTS).toHaveLength(15);
  });
});

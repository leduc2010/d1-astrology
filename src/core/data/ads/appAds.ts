import {
  AdManager,
  DEFAULT_ADS_CONFIG,
  NO_AD_NETWORK,
  parseUnitIds,
  type AdFormat,
  type AdNetwork,
  type AdsConfig,
  type PlacementConfig,
} from 'rn-ads';

import { AD_PLACEMENTS, adFormatOf } from '../../model';
import { TEST_UNIT_IDS, type AdsConfig as RemoteAdsConfig } from '../../telemetry';

import type { RewardedAds } from './rewardedAds';

/** The owner's ad choices that every request reads (the Privacy screen's switch). */
export class AdPreferences {
  private on = false;

  /** Off by default: ads are non-personalised until the owner turns this on. */
  get personalized(): boolean {
    return this.on;
  }

  setPersonalized(on: boolean): void {
    this.on = on;
  }
}

/**
 * Google Mobile Ads, or no network where its native module is missing (web, Expo Go). The SDK
 * never gets anything about the owner: no keywords, no content URL, never birth data.
 */
function googleNetwork(preferences: AdPreferences): { network: AdNetwork; testIds: Readonly<Record<AdFormat, string>> } | null {
  try {
    // Loaded lazily so a build without the native module still starts, with no ads.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const google = require('rn-ads/google') as typeof import('rn-ads/google');
    return {
      network: google.createGoogleNetwork({ nonPersonalizedOnly: () => !preferences.personalized }),
      testIds: google.GOOGLE_TEST_UNIT_IDS,
    };
  } catch {
    return null;
  }
}

export type AppAds = {
  readonly manager: AdManager;
  readonly preferences: AdPreferences;
  /** Google's test unit per format for this platform (debug builds load only these). */
  readonly testUnitIds: Readonly<Record<AdFormat, string>>;
};

const ANDROID_TEST_UNIT_IDS: Readonly<Record<AdFormat, string>> = TEST_UNIT_IDS;

export function createAppAds(network?: AdNetwork): AppAds {
  const preferences = new AdPreferences();
  const google = network ? null : googleNetwork(preferences);
  return Object.freeze({
    manager: new AdManager(network ?? google?.network ?? NO_AD_NETWORK),
    preferences,
    testUnitIds: google?.testIds ?? ANDROID_TEST_UNIT_IDS,
  });
}

/**
 * The manager's config from the app's remote values: each placement's switch and its unit IDs
 * (several are tried in order). Debug builds use Google's test unit of each format instead, so
 * a developer never loads a real ad; release builds have none until remote config sends them.
 */
export function appAdsConfig(remote: RemoteAdsConfig, debug: boolean, testUnitIds: Readonly<Record<AdFormat, string>>): AdsConfig {
  const placements: Record<string, PlacementConfig> = {};
  for (const placement of AD_PLACEMENTS) {
    const format = adFormatOf(placement) as AdFormat;
    placements[placement] = Object.freeze({
      enabled: remote.enabled.has(placement),
      unitIds: Object.freeze(debug ? [testUnitIds[format]] : parseUnitIds(remote.unitIds[placement] ?? '')),
    });
  }
  // The master switch is already folded into `remote.enabled`.
  return Object.freeze({ ...DEFAULT_ADS_CONFIG, ...remote.timing, enabled: true, placements: Object.freeze(placements) });
}

/** A rewarded placement as the app's [RewardedAds]: earned only when watched to the end. */
export class PlacementRewardedAds implements RewardedAds {
  constructor(
    private readonly manager: AdManager,
    private readonly placement: string,
  ) {}

  async show(): Promise<boolean> {
    const earned = await this.manager.showReward(this.placement);
    // Have the next one ready for the next tap.
    void this.manager.preloadReward(this.placement);
    return earned;
  }
}

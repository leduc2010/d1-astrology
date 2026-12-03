import { createContext, createElement, useContext, useState, type ReactNode } from 'react';

import { AdPlacement } from '../model';
import { createTelemetry, type Telemetry } from '../telemetry';
import { createAppAds, PlacementRewardedAds, type AppAds } from './ads/appAds';
import type { RewardedAds } from './ads/rewardedAds';
import { askAiFromEnv, type AskAi, type MatchAi, type VedicAi } from './ai/askAi';
import { createAskUsageRepository, type AskUsageRepository } from './askUsageRepository';
import type { Billing } from './billing/billing';
import { StubBilling } from './billing/stubBilling';
import { DataEraser } from './dataEraser';
import { createPartnerRepository, type PartnerRepository } from './partnerRepository';
import { createProfileRepository, type ProfileRepository } from './profileRepository';
import { createSettingsRepository, type SettingsRepository } from './settingsRepository';
import {
  createMatchReadingRepository,
  createVedicReadingRepository,
  type VedicReadingRepository,
} from './vedicReadingRepository';
import { createAsyncStorageStore } from './storage/asyncStorageStore';
import type { KeyValueStore } from './storage/keyValueStore';

/** The app-wide data singletons, the counterpart of the Kotlin Hilt graph for core/data. */
export interface AppServices {
  readonly settings: SettingsRepository;
  readonly profile: ProfileRepository;
  readonly partners: PartnerRepository;
  readonly askUsage: AskUsageRepository;
  readonly billing: Billing;
  /** Placement-based ads (rn-ads over Google Mobile Ads) and the owner's ad choices. */
  readonly ads: AppAds;
  readonly rewardedAds: RewardedAds;
  readonly eraser: DataEraser;
  /** Remote config, analytics and crash reports; no vendor SDK and never any birth data. */
  readonly telemetry: Telemetry;
  /** The online Ask AI proxy, or null when the build has none (Ask AI answers offline). */
  readonly askAi: AskAi | null;
  /** The same proxy's Vedic readings, or null without one. RN-only. */
  readonly vedicAi: VedicAi | null;
  /** Vedic readings kept on the device and the ones unlocked with an ad. RN-only. */
  readonly vedicReadings: VedicReadingRepository;
  /** Rewarded ad that unlocks a Vedic reading. RN-only. */
  readonly vedicRewardedAds: RewardedAds;
  /** The same proxy's match readings, or null without one. RN-only (P13). */
  readonly matchAi: MatchAi | null;
  /** Match readings kept on the device and the ones unlocked with an ad. */
  readonly matchReadings: VedicReadingRepository;
  /** Rewarded ad that unlocks a match reading. */
  readonly matchRewardedAds: RewardedAds;
}

/** Store-backed services can be swapped (a real store SDK, fakes in tests); repositories cannot. */
export interface ServiceOverrides {
  readonly billing?: Billing;
  readonly ads?: AppAds;
  readonly rewardedAds?: RewardedAds;
  readonly telemetry?: Telemetry;
  /** null forces the offline answers. */
  readonly askAi?: AskAi | null;
  /** null: no online Vedic readings. */
  readonly vedicAi?: VedicAi | null;
  readonly vedicRewardedAds?: RewardedAds;
  /** null: no online match readings. */
  readonly matchAi?: MatchAi | null;
  readonly matchRewardedAds?: RewardedAds;
}

/** Builds every service over one [store], AsyncStorage by default. Call once per app. */
export function createAppServices(
  store: KeyValueStore = createAsyncStorageStore(),
  overrides: ServiceOverrides = {},
): AppServices {
  const settings = createSettingsRepository(store);
  const profile = createProfileRepository(store);
  const partners = createPartnerRepository(store);
  const ads = overrides.ads ?? createAppAds();
  const proxy = askAiFromEnv();
  const vedicReadings = createVedicReadingRepository(store);
  const matchReadings = createMatchReadingRepository(store);
  return Object.freeze({
    settings,
    profile,
    partners,
    askUsage: createAskUsageRepository(store),
    billing: overrides.billing ?? new StubBilling(),
    ads,
    rewardedAds: overrides.rewardedAds ?? new PlacementRewardedAds(ads.manager, AdPlacement.REWARD_CHAT),
    eraser: new DataEraser(partners, profile, settings, [vedicReadings, matchReadings]),
    telemetry: overrides.telemetry ?? createTelemetry(),
    askAi: overrides.askAi !== undefined ? overrides.askAi : proxy,
    vedicAi: overrides.vedicAi !== undefined ? overrides.vedicAi : proxy,
    vedicReadings,
    vedicRewardedAds: overrides.vedicRewardedAds ?? new PlacementRewardedAds(ads.manager, AdPlacement.REWARD_VEDIC),
    matchAi: overrides.matchAi !== undefined ? overrides.matchAi : proxy,
    matchReadings,
    matchRewardedAds: overrides.matchRewardedAds ?? new PlacementRewardedAds(ads.manager, AdPlacement.REWARD_MATCH),
  });
}

const ServicesContext = createContext<AppServices | null>(null);

export interface ServicesProviderProps {
  /** The services to share; built over AsyncStorage on first render when omitted. */
  readonly services?: AppServices;
  readonly children?: ReactNode;
}

export function ServicesProvider({ services, children }: ServicesProviderProps) {
  const [fallback] = useState<AppServices | null>(() => (services ? null : createAppServices()));
  const value = services ?? fallback;
  return createElement(ServicesContext.Provider, { value }, children);
}

/** The services of the nearest [ServicesProvider]; throws outside one. */
export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be called inside a ServicesProvider');
  return services;
}

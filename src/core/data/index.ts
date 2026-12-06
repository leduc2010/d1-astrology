// Public surface of core/data: storage-backed repositories, billing and ads seams, birth resolving.
export { AdPreferences, appAdsConfig, createAppAds, PlacementRewardedAds, type AppAds } from './ads/appAds';
export { StubRewardedAds, type RewardedAds } from './ads/rewardedAds';
export {
  AskAiError,
  askAiFromEnv,
  HttpAskAi,
  type AskAi,
  type AskAiFailure,
  type AskAiRequest,
  type AskAiTurn,
  type MatchAi,
  type MatchBond,
  type MatchReadingKind,
  type MatchReadingRequest,
  type VedicAi,
  type VedicReadingKind,
  type VedicReadingRequest,
} from './ai/askAi';
export {
  createMatchReadingRepository,
  createVedicReadingRepository,
  MAX_VEDIC_READINGS,
  type VedicReadingRepository,
} from './vedicReadingRepository';
export {
  ASK_USAGE_FILE,
  askUsage,
  createAskUsageRepository,
  type AskUsage,
  type AskUsageRepository,
} from './askUsageRepository';
export {
  Membership,
  planOffer,
  premiumOf,
  PurchaseResult,
  type Billing,
  type PlanOffer,
} from './billing/billing';
export { STUB_OFFERS, StubBilling } from './billing/stubBilling';
export {
  birthStrength,
  pillarsStrength,
  resolveBirth,
  ResolvedBirth,
  type BirthPillars,
} from './chart/resolvedBirth';
export { DataEraser, EraseStatus } from './dataEraser';
export {
  useAskUsage,
  useEraseStatus,
  useMembership,
  usePartners,
  usePrimaryProfile,
  useRepository,
  useSettings,
  useStateValue,
} from './hooks';
export { createPartnerRepository, PARTNERS_FILE, type PartnerRepository } from './partnerRepository';
export {
  BirthZones,
  fixedOffsetZone,
  isInVietnam,
  isSouthVietnam,
  utcOffsetMinutes,
  VIETNAM_ZONE,
  zoneForCoordinates,
} from './place/birthZones';
export { foldPlaceText, PlaceCatalog, searchPlaces } from './place/placeCatalog';
export {
  hasOnlinePlaceSearch,
  HttpPlaceSearch,
  mergePlaces,
  type OnlinePlaceSearch,
  parsePlaces,
  PlaceLookup,
  placeSearchFromEnv,
  PlaceSearchError,
} from './place/onlinePlaces';
export { parseOffsetSeconds, ZoneError } from './place/zoneOffset';
export { createProfileRepository, PROFILE_FILE, type ProfileRepository } from './profileRepository';
export {
  createAppServices,
  ServicesProvider,
  useServices,
  type AppServices,
  type ServiceOverrides,
  type ServicesProviderProps,
} from './services';
export { createSettingsRepository, SETTINGS_FILE, type SettingsRepository } from './settingsRepository';
export type { ObservableRepository } from './state/repository';
export { deepEqual, MutableState, type ReadonlyState } from './state/state';
export { createAsyncStorageStore } from './storage/asyncStorageStore';
export { MemoryKeyValueStore, type KeyValueStore } from './storage/keyValueStore';
export { delay } from './time/delay';
export { civilOfEpochDay, epochDayOf, plusMonths, plusYears } from './time/epochDay';
export { minuteTicks } from './time/ticker';

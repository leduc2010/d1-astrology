import { AD_PLACEMENTS, AdFormat, adFormatOf, AdPlacement, type AskLimits } from '../model';
import { DEFAULT_ADS_CONFIG, parseAdsConfig, parseUnitIds } from 'rn-ads';

import { REMOTE_DEFAULTS, type RemoteKey, RemoteKeys } from './remoteKeys';

/** Reads one raw remote value; empty when the key is unknown. */
export type RemoteSource = (key: RemoteKey) => string;

/** Google's published test units, loaded by debug builds only. */
export const TEST_UNIT_IDS: Readonly<Record<AdFormat, string>> = Object.freeze({
  [AdFormat.NATIVE]: 'ca-app-pub-3940256099942544/2247696110',
  [AdFormat.REWARDED]: 'ca-app-pub-3940256099942544/5224354917',
  [AdFormat.INTERSTITIAL]: 'ca-app-pub-3940256099942544/1033173712',
  [AdFormat.APP_OPEN]: 'ca-app-pub-3940256099942544/9257395921',
});

/**
 * Which placements may show, and their AdMob unit IDs. Placements are fixed in code: remote
 * config can only switch them on or off, never add one to a screen that has none.
 */
/** Waits and gaps of the ad manager, in ms (remote keys in seconds, clamped by rn-ads). */
export interface AdsTiming {
  readonly interIntervalMs: number;
  readonly interTimeoutMs: number;
  readonly rewardTimeoutMs: number;
  readonly appOpenTimeoutMs: number;
  readonly nativeTimeoutMs: number;
  readonly nativeReloadMs: number;
  readonly collapReloadMs: number;
  /** Native ads kept loaded per placement before its screen opens. */
  readonly alwaysPreloadNative: Readonly<Record<string, number>>;
  readonly resumeMinBackgroundMs: number;
}

const DEFAULT_ADS_TIMING: AdsTiming = Object.freeze({
  interIntervalMs: DEFAULT_ADS_CONFIG.interIntervalMs,
  interTimeoutMs: DEFAULT_ADS_CONFIG.interTimeoutMs,
  rewardTimeoutMs: DEFAULT_ADS_CONFIG.rewardTimeoutMs,
  appOpenTimeoutMs: DEFAULT_ADS_CONFIG.appOpenTimeoutMs,
  nativeTimeoutMs: DEFAULT_ADS_CONFIG.nativeTimeoutMs,
  nativeReloadMs: DEFAULT_ADS_CONFIG.nativeReloadMs,
  collapReloadMs: DEFAULT_ADS_CONFIG.collapReloadMs,
  alwaysPreloadNative: DEFAULT_ADS_CONFIG.alwaysPreloadNative,
  resumeMinBackgroundMs: DEFAULT_ADS_CONFIG.resumeMinBackgroundMs,
});

export interface AdsConfig {
  readonly enabled: ReadonlySet<AdPlacement>;
  /** Unit IDs per placement; several are joined with commas and tried in order. */
  readonly unitIds: Readonly<Partial<Record<AdPlacement, string>>>;
  readonly timing: AdsTiming;
}

export function adsConfig(
  enabled: Iterable<AdPlacement> = AD_PLACEMENTS,
  unitIds: Partial<Record<AdPlacement, string>> = {},
  timing: AdsTiming = DEFAULT_ADS_TIMING,
): AdsConfig {
  return Object.freeze({ enabled: new Set(enabled), unitIds: Object.freeze({ ...unitIds }), timing });
}

/**
 * The unit ID to load: Google's test ID in debug builds, otherwise the remote one. Null when the
 * placement is off or has no valid ID, so nothing real loads by default.
 */
export function unitIdFor(ads: AdsConfig, placement: AdPlacement, isDebug: boolean): string | null {
  if (!ads.enabled.has(placement)) return null;
  if (isDebug) return TEST_UNIT_IDS[adFormatOf(placement)];
  return ads.unitIds[placement] ?? null;
}

/** The app's remote-tunable values, already checked and clamped to safe ranges. */
export interface RemoteValues {
  readonly premiumEnabled: boolean;
  readonly askLimits: AskLimits;
  readonly ads: AdsConfig;
  /** Off answers Ask AI from the offline readings even when the build has the proxy. */
  readonly aiOnlineEnabled: boolean;
}


type IntRange = readonly [min: number, max: number];
const FREE_RANGE: IntRange = [1, 20];
const ADS_RANGE: IntRange = [0, 10];
const PREMIUM_RANGE: IntRange = [1, 100];
const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

export function remoteValuesFrom(source: RemoteSource): RemoteValues {
  const raw = (key: RemoteKey) => source(key).trim() || REMOTE_DEFAULTS[key];
  const bool = (key: RemoteKey) => strictBoolean(raw(key)) ?? REMOTE_DEFAULTS[key] === 'true';
  const int = (key: RemoteKey, range: IntRange) =>
    clamp(strictInt(raw(key)) ?? Number(REMOTE_DEFAULTS[key]), range);

  // The timing keys share rn-ads' parser (same names and bounds as the Leansoft SDK).
  const lib = parseAdsConfig((key) => (key in REMOTE_DEFAULTS ? raw(key as RemoteKey) : ''), AD_PLACEMENTS);
  const timing: AdsTiming = Object.freeze({
    interIntervalMs: lib.interIntervalMs,
    interTimeoutMs: lib.interTimeoutMs,
    rewardTimeoutMs: lib.rewardTimeoutMs,
    appOpenTimeoutMs: lib.appOpenTimeoutMs,
    nativeTimeoutMs: lib.nativeTimeoutMs,
    nativeReloadMs: lib.nativeReloadMs,
    collapReloadMs: lib.collapReloadMs,
    alwaysPreloadNative: lib.alwaysPreloadNative,
    resumeMinBackgroundMs: lib.resumeMinBackgroundMs,
  });
  const ads = adsConfigFrom(
    bool(RemoteKeys.ADS_ENABLED),
    raw(RemoteKeys.AD_ENABLE_PLACEMENT),
    raw(RemoteKeys.AD_UNIT_ID_PLACEMENT),
    timing,
  );
  const freePerDay = int(RemoteKeys.ASK_FREE_PER_DAY, FREE_RANGE);
  const askLimits: AskLimits = Object.freeze({
    freePerDay,
    // No rewarded ad, no ad credits to earn.
    adsPerDay: ads.enabled.has(AdPlacement.REWARD_CHAT) ? int(RemoteKeys.ASK_ADS_PER_DAY, ADS_RANGE) : 0,
    // Premium never gets fewer questions than the free plan.
    premiumPerDay: Math.max(int(RemoteKeys.ASK_PREMIUM_PER_DAY, PREMIUM_RANGE), freePerDay),
  });
  return Object.freeze({
    premiumEnabled: bool(RemoteKeys.PREMIUM_ENABLED),
    askLimits,
    ads,
    aiOnlineEnabled: bool(RemoteKeys.AI_ONLINE_ENABLED),
  });
}

function adsConfigFrom(masterOn: boolean, enabledJson: string, unitIdsJson: string, timing: AdsTiming): AdsConfig {
  const switches = objectOrNull(enabledJson) ?? objectOrNull(REMOTE_DEFAULTS[RemoteKeys.AD_ENABLE_PLACEMENT]);
  const ids = objectOrNull(unitIdsJson);
  // Like kotlinx `booleanOrNull`, a primitive whose text is exactly "true" counts as on.
  const enabled = masterOn ? AD_PLACEMENTS.filter((p) => primitiveText(switches?.[p]) === 'true') : [];
  const unitIds: Partial<Record<AdPlacement, string>> = {};
  for (const placement of AD_PLACEMENTS) {
    // One ID, or several tried in order ("id1,id2"); invalid ones are dropped.
    const list = parseUnitIds(ids?.[placement]);
    if (list.length > 0) unitIds[placement] = list.join(',');
  }
  return adsConfig(enabled, unitIds, timing);
}

function objectOrNull(text: string): Readonly<Record<string, unknown>> | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function primitiveText(value: unknown): string | null {
  return typeof value === 'boolean' || typeof value === 'string' || typeof value === 'number' ? String(value) : null;
}

/** Kotlin `toBooleanStrictOrNull`: exactly "true" or "false". */
function strictBoolean(text: string): boolean | null {
  if (text === 'true') return true;
  if (text === 'false') return false;
  return null;
}

/** Kotlin `toIntOrNull`: an optional sign and digits, within 32 bits. */
function strictInt(text: string): number | null {
  if (!/^[+-]?\d+$/.test(text)) return null;
  const value = Number(text);
  return value >= INT_MIN && value <= INT_MAX ? value : null;
}

function clamp(value: number, [min, max]: IntRange): number {
  return Math.min(Math.max(value, min), max);
}

/** What the app runs on with no remote config at all: the in-app defaults, parsed like any value. */
export const DEFAULT_REMOTE_VALUES: RemoteValues = remoteValuesFrom(() => '');

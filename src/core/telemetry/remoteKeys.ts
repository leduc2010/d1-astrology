/** Remote config keys and their in-app defaults (the app behaves the same with no backend). */
export const RemoteKeys = Object.freeze({
  PREMIUM_ENABLED: 'premium_enabled',
  ASK_FREE_PER_DAY: 'ask_free_per_day',
  ASK_ADS_PER_DAY: 'ask_ads_per_day',
  ASK_PREMIUM_PER_DAY: 'ask_premium_per_day',
  ADS_ENABLED: 'ads_enabled',
  AD_ENABLE_PLACEMENT: 'ad_enable_placement',
  AD_UNIT_ID_PLACEMENT: 'ad_unit_id_placement',
  /** Seconds between two interstitial or app-open ads (Leansoft `inter_intervals`). */
  INTER_INTERVALS: 'inter_intervals',
  INTER_TIMEOUT: 'inter_timeout',
  REWARD_TIMEOUT: 'reward_timeout',
  APP_OPEN_TIMEOUT: 'app_open_timeout',
  NATIVE_TIMEOUT: 'native_timeout',
  /** Seconds between native ad refreshes; 0 keeps one ad per visit. */
  NATIVE_RELOAD_INTERVAL: 'native_reload_interval',
  /** Seconds between collapsible native refreshes (Leansoft `time_reload_collap_ad`). */
  TIME_RELOAD_COLLAP_AD: 'time_reload_collap_ad',
  /** {"placement": count}: native ads kept loaded before their screen opens. */
  ALWAYS_PRELOAD_NATIVE: 'always_preload_native',
  /** Seconds away from the app before the resume app-open ad may show. */
  AOA_RESUME_MIN_BACKGROUND: 'aoa_resume_min_background',
  /** Kill switch for the online Ask AI (cost or provider trouble): off answers offline. */
  AI_ONLINE_ENABLED: 'ai_online_enabled',
});

export type RemoteKey = (typeof RemoteKeys)[keyof typeof RemoteKeys];

export const REMOTE_DEFAULTS: Readonly<Record<RemoteKey, string>> = Object.freeze({
  [RemoteKeys.PREMIUM_ENABLED]: 'true',
  [RemoteKeys.ASK_FREE_PER_DAY]: '3',
  [RemoteKeys.ASK_ADS_PER_DAY]: '5',
  [RemoteKeys.ASK_PREMIUM_PER_DAY]: '30',
  [RemoteKeys.ADS_ENABLED]: 'true',
  [RemoteKeys.AD_ENABLE_PLACEMENT]:
    '{"native_media_today":true,"native_media_calendar":true,"native_media_charts":true,"native_media_readings":true,"native_media_match":true,' +
    '"native_collap_chart":true,"native_collap_reading":true,"native_collap_day":true,"native_collap_match":true,' +
    '"inter_open":true,"inter_back":true,"inter_match_result":true,"aoa_splash":true,"aoa_resume":true,"reward_chat":true,"reward_vedic":true,"reward_match":true}',
  // Empty: no unit ID ships in the repo, so release builds load nothing until remote config has one.
  [RemoteKeys.AD_UNIT_ID_PLACEMENT]: '{}',
  // A little calmer than Leansoft's 15 s: full-screen ads only at natural breaks.
  [RemoteKeys.INTER_INTERVALS]: '20',
  [RemoteKeys.INTER_TIMEOUT]: '10',
  [RemoteKeys.REWARD_TIMEOUT]: '30',
  [RemoteKeys.APP_OPEN_TIMEOUT]: '15',
  [RemoteKeys.NATIVE_TIMEOUT]: '15',
  [RemoteKeys.NATIVE_RELOAD_INTERVAL]: '0',
  [RemoteKeys.TIME_RELOAD_COLLAP_AD]: '30',
  [RemoteKeys.ALWAYS_PRELOAD_NATIVE]: '{"native_media_today":1,"native_collap_chart":1,"native_collap_reading":1}',
  [RemoteKeys.AOA_RESUME_MIN_BACKGROUND]: '30',
  [RemoteKeys.AI_ONLINE_ENABLED]: 'true',
});

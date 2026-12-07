import { Stack, usePathname, useSegments } from 'expo-router';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { reloadAppAsync } from 'expo';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AD_PLACEMENTS, AdPlacement } from '@/core/model';
import {
  appAdsConfig,
  EraseStatus,
  Membership,
  ServicesProvider,
  useEraseStatus,
  useMembership,
  usePrimaryProfile,
  useServices,
  useSettings,
} from '@/core/data';
import {
  adImpressionEvent,
  enableTelemetry,
  screenNameOfSegments,
  screenViewEvent,
  useRemoteValues,
} from '@/core/telemetry';
import {
  AD_LOADING_MS,
  AdLoadingLayer,
  AdPlacementsProvider,
  PremiumOfferedProvider,
  setLeaveAppListener,
} from '@/core/ui';
import { DesignSystemProvider, StarfieldBackground, useOrtusFonts, useReducedMotion } from '@/designsystem';
import { useLuckyCakeFirstAsk, useLuckyCakeOpen, useLuckyCakeSync } from '@/features/luckyCake';
import { NoNetworkGate } from '@/features/network';
import { AppSplash } from '@/features/splash';
import { AdsProvider, useAdManager, useAdsVersion, useAppOpenAfterSplash, useAppOpenOnResume } from 'rn-ads';
import {
  applyLayoutDirection,
  getAppLanguageOverride,
  getDeviceLanguage,
  isSupportedLanguage,
  type LanguageCode,
  setAppLanguage,
} from '@/i18n';
import { navigateToLuckyCake, Paths, restartAtOnboarding } from '@/navigation/routes';
import { SoundProvider } from '@/sound';

/** Whether this build sells Premium at all (Kotlin `BuildConfig.PREMIUM_ENABLED`, off by default). */
const PREMIUM_ENABLED = process.env.EXPO_PUBLIC_PREMIUM_ENABLED === 'true';

// The native launch screen is held until the fonts are in, then the animated splash takes over.
SplashScreen.preventAutoHideAsync().catch(() => {
  // Already hidden (fast refresh): nothing to hold.
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ServicesProvider>
          <AppRoot />
        </ServicesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Kotlin `MainActivity` + `OrtusApp`: theme, sound, one shared starfield, then the stack. */
function AppRoot() {
  const [fontsLoaded, fontError] = useOrtusFonts();
  const settings = useSettings();
  const profile = usePrimaryProfile();
  const { telemetry, ads } = useServices();
  const remote = useRemoteValues(telemetry.remote);
  const membership = useMembership();
  const fontsReady = fontsLoaded || fontError !== null;
  // Settings and the profile are read before the app shows, so its first frame has the right start screen.
  const ready = fontsReady && settings !== undefined && profile !== undefined;
  const [splashDone, setSplashDone] = useState(false);
  const hideLaunchScreen = useCallback(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  // Before the first screen renders, so its strings are already in the chosen language.
  const chosen = settings?.language ?? null;
  const language = chosen !== null && isSupportedLanguage(chosen) ? chosen : null;
  const loaded = settings !== undefined;
  // Runs during render on purpose, but only when the choice differs from the one i18n last
  // applied, so a repeated render (StrictMode, the same settings again) changes nothing.
  if (loaded && getAppLanguageOverride() !== language) void setAppLanguage(language);
  const directionChanged = useMemo(() => {
    if (!loaded) return false;
    return applyLayoutDirection(language ?? getDeviceLanguage());
  }, [loaded, language]);

  // RN reads the layout direction only at start-up: reload once when the owner switches into or
  // out of Arabic. At start-up itself the forced direction is simply used from the next launch.
  const startLanguage = useRef<LanguageCode | null | undefined>(undefined);
  useEffect(() => {
    if (!loaded) return;
    if (startLanguage.current === undefined) {
      startLanguage.current = language;
      return;
    }
    if (directionChanged && language !== startLanguage.current) reloadAppAsync().catch(() => undefined);
  }, [loaded, language, directionChanged]);

  // Anonymous analytics and crash reports are always on (no birth details ever reach them).
  useEffect(() => {
    enableTelemetry(telemetry);
  }, [telemetry]);

  useEffect(() => {
    telemetry.remote.refresh().catch(() => undefined);
  }, [telemetry]);

  // Ads: remote config switches slots (never adds one); debug builds load Google's test units.
  useEffect(() => {
    ads.manager.setConfig(appAdsConfig(remote.ads, __DEV__, ads.testUnitIds));
  }, [ads, remote.ads]);
  // Premium members get no ads, nor does anyone before the store answers (no cold-start flash).
  useEffect(() => {
    ads.manager.removeAllAds(membership !== Membership.Free);
  }, [ads, membership]);
  // Ads may be personalized; where the consent law applies, Google's consent form (UMP) decides.
  useEffect(() => {
    ads.preferences.setPersonalized(true);
  }, [ads]);
  // Revenue goes to analytics (anonymous, no birth details).
  useEffect(
    () => ads.manager.onRevenue((revenue) => telemetry.analytics.log(adImpressionEvent(revenue))),
    [ads, telemetry],
  );
  const adsVersion = useAdsVersion(ads.manager);
  // Consent (UMP, where the law asks) and the SDK start while the splash plays (as the Leansoft
  // splash does), so the first ads are loaded by the time it ends; only for someone who would see ads.
  const wantsAds = ready && AD_PLACEMENTS.some((p) => ads.manager.isEnabled(p));
  useEffect(() => {
    if (wantsAds) void ads.manager.start();
  }, [ads, wantsAds, adsVersion]);
  // The slots that may show now: configured, consented, not Premium.
  const placements = useMemo(
    () => new Set(adsVersion >= 0 ? AD_PLACEMENTS.filter((p) => ads.manager.canRequest(p)) : []),
    [ads, adsVersion],
  );
  // Full-screen ads are loaded as soon as ads may load and kept ready (placements sharing units
  // share one), so a show rarely has to wait.
  useEffect(() => {
    const m = ads.manager;
    if (placements.has(AdPlacement.INTER_OPEN)) void m.preloadInter(AdPlacement.INTER_OPEN);
    if (placements.has(AdPlacement.INTER_BACK)) void m.preloadInter(AdPlacement.INTER_BACK);
    if (placements.has(AdPlacement.AOA_SPLASH)) void m.preloadAppOpen(AdPlacement.AOA_SPLASH);
    if (placements.has(AdPlacement.REWARD_CHAT)) void m.preloadReward(AdPlacement.REWARD_CHAT);
    if (placements.has(AdPlacement.REWARD_VEDIC)) void m.preloadReward(AdPlacement.REWARD_VEDIC);
    if (placements.has(AdPlacement.REWARD_MATCH)) void m.preloadReward(AdPlacement.REWARD_MATCH);
  }, [ads, placements]);
  // Whether this launch is a return visit: decided once, before onboarding can change it.
  const [returning, setReturning] = useState<boolean | null>(null);
  const firstReturning = ready ? settings.onboardingCompleted && profile !== null : null;
  // Set during render (React's derived-state pattern): it settles once and never changes.
  if (returning === null && firstReturning !== null) setReturning(firstReturning);

  // The wordmark needs the fonts; until then the native launch screen stays up.
  if (!fontsReady) return null;

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <HiddenNavigationBar />
      {/* Slots stay in place so the splash keeps running while the app mounts beneath it. */}
      <View
        style={styles.fill}
        accessibilityElementsHidden={!splashDone}
        importantForAccessibility={splashDone ? 'auto' : 'no-hide-descendants'}
      >
        {ready ? (
          <DesignSystemProvider reducedMotion={settings.reducedMotion}>
            <SoundProvider enabled={settings.soundEnabled}>
              <StarfieldBackground style={styles.fill}>
                <LuckyCakeSync
                  enabled={settings.luckyCakeEnabled}
                  active={splashDone && settings.onboardingCompleted && profile !== null}
                />
                <PremiumOfferedProvider value={PREMIUM_ENABLED && remote.premiumEnabled}>
                  <AdsProvider manager={ads.manager}>
                    <AdsLifecycle active={splashDone} returning={returning === true} />
                    <AdPlacementsProvider value={placements}>
                      {/* A restored install can say onboarding is done while no profile exists: ask again then. */}
                      <AppStack needsOnboarding={!settings.onboardingCompleted || profile === null} />
                    </AdPlacementsProvider>
                    <AdLoadingLayer />
                  </AdsProvider>
                  {/* Covers the whole app while offline; closes by itself when the network is back. */}
                  <NoNetworkGate active={splashDone} />
                </PremiumOfferedProvider>
              </StarfieldBackground>
            </SoundProvider>
          </DesignSystemProvider>
        ) : null}
      </View>
      {splashDone ? null : (
        <DesignSystemProvider reducedMotion={settings?.reducedMotion ?? false}>
          <AppSplash ready={ready} onShown={hideLaunchScreen} onFinished={finishSplash} />
        </DesignSystemProvider>
      )}
    </View>
  );
}

/**
 * Books (or clears) the morning lucky cake notifications, asks for notifications once the main app
 * is on screen (the lucky cake is on by default), and opens a morning's page when its notification
 * is tapped; renders nothing.
 */
function LuckyCakeSync({ enabled, active }: { enabled: boolean; active: boolean }) {
  const { settings, ads } = useServices();
  const save = useCallback(
    (next: boolean) => {
      settings.setLuckyCakeEnabled(next).catch(() => {
        // Not saved: the next launch asks again, which the system answers without a prompt.
      });
    },
    [settings],
  );
  const busy = useCallback(() => ads.manager.isShowingFullScreen || ads.manager.isLoadingForShow, [ads]);
  useLuckyCakeSync(enabled);
  useLuckyCakeFirstAsk({ active, enabled, save, busy });
  useLuckyCakeOpen(active, navigateToLuckyCake);
  return null;
}

/**
 * Android: the system navigation bar stays hidden in the app (a swipe from the bottom edge shows
 * it for a moment). Full-screen ads and trips out of the app can bring it back, so it is hidden
 * again whenever the app returns to the front.
 */
function HiddenNavigationBar() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const hide = () => void NavigationBar.setVisibilityAsync('hidden').catch(() => undefined);
    hide();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') hide();
    });
    return () => subscription.remove();
  }, []);
  return null;
}

/**
 * App-wide ad behaviour: the `aoa_splash` app-open ad as the splash ends (return visits only,
 * and only one already loaded: nobody waits past the splash), the `aoa_resume` ad on coming back,
 * and no resume ad after the owner left on purpose through a link.
 */
function AdsLifecycle({ active, returning }: { active: boolean; returning: boolean }) {
  const manager = useAdManager();
  useEffect(() => {
    setLeaveAppListener(() => manager?.disableResumeOnce());
    return () => setLeaveAppListener(null);
  }, [manager]);
  useAppOpenAfterSplash(AdPlacement.AOA_SPLASH, { active, returning });
  useAppOpenOnResume(AdPlacement.AOA_RESUME, active, { loadingMs: AD_LOADING_MS });
  return null;
}

function AppStack({ needsOnboarding }: { needsOnboarding: boolean }) {
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const erase = useEraseStatus();
  useScreenViews();

  // The profile vanished while the app ran (erase-all): start over at onboarding. Mid-erase the
  // profile is already gone; wait, so a failure is shown on Privacy instead of being skipped.
  const restart = needsOnboarding && erase !== EraseStatus.Erasing && pathname !== Paths.onboarding;
  useEffect(() => {
    if (restart) restartAtOnboarding();
  }, [restart]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: styles.transparent,
        // New content drifts into focus; nothing moves when the user asked for less motion.
        animation: reduced ? 'none' : 'fade',
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
    </Stack>
  );
}

/** Logs each screen once by its route name only; never a parameter, so no birth data can leak. */
function useScreenViews() {
  const { telemetry } = useServices();
  const segments = useSegments();
  const screen = screenNameOfSegments(segments);
  useEffect(() => {
    if (screen !== null) telemetry.analytics.log(screenViewEvent(screen));
  }, [telemetry, screen]);
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  transparent: { backgroundColor: 'transparent' },
});

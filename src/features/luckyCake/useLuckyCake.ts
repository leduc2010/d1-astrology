import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { useT } from '@/i18n';
import { LUCKY_CAKE_HOUR } from './luckyCakePlan';
import {
  configureLuckyCakeHandler,
  luckyCakeTexts,
  readLuckyCakePermission,
  requestLuckyCakePermission,
  syncLuckyCake,
  type LuckyCakePermission,
} from './luckyCakeNotifications';

/** Local notifications exist on Android and iOS only; the Me row is hidden elsewhere. */
export const LUCKY_CAKE_SUPPORTED = Platform.OS === 'android' || Platform.OS === 'ios';

/** Counts the returns to the foreground, so effects can run again on each one. */
function useResumeCount(): number {
  const [resumes, setResumes] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setResumes((count) => count + 1);
    });
    return () => subscription.remove();
  }, []);
  return resumes;
}

/**
 * Keeps the booked mornings in step with the setting, the app language and the permission: on
 * start, on each change and on each return to the app (which also slides the 30-day window on).
 * Mount once, at the app root, once the settings are loaded.
 */
export function useLuckyCakeSync(enabled: boolean): void {
  const t = useT();
  const resumes = useResumeCount();
  useEffect(() => {
    if (LUCKY_CAKE_SUPPORTED) configureLuckyCakeHandler();
  }, []);
  useEffect(() => {
    if (!LUCKY_CAKE_SUPPORTED) return;
    syncLuckyCake({ enabled, texts: luckyCakeTexts(t), now: new Date() }).catch(() => {
      // Booking failed (scheduler unavailable): the next start or resume tries again.
    });
  }, [enabled, t, resumes]);
}

export interface LuckyCakeToggle {
  /** The switch: on only while the owner wants it and the system allows it. */
  readonly on: boolean;
  /** Notifications were refused for good; the switch then opens the phone's settings. */
  readonly blocked: boolean;
  readonly onChange: (next: boolean) => void;
}

/**
 * The Me switch. Turning it on is the only moment the app asks for notifications, and only if the
 * system still lets it ask; a refusal leaves the switch off and is never asked again on its own.
 */
export function useLuckyCakeToggle(enabled: boolean, save: (enabled: boolean) => void): LuckyCakeToggle {
  const t = useT();
  const resumes = useResumeCount();
  const [permission, setPermission] = useState<LuckyCakePermission | null>(null);

  useEffect(() => {
    if (!LUCKY_CAKE_SUPPORTED) return;
    let live = true;
    readLuckyCakePermission().then(
      (answer) => live && setPermission(answer),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [resumes]);

  const turnOn = useCallback(async () => {
    // Decide on a fresh answer: the one read on the last resume may be stale or not read yet.
    const current = await readLuckyCakePermission();
    setPermission(current);
    if (current === 'blocked') {
      // The owner asked for it: keep the wish, so allowing notifications in settings is enough.
      // The switch stays off (it needs the permission) and nothing is booked until then.
      save(true);
      await Linking.openSettings();
      return;
    }
    const answer = await requestLuckyCakePermission(luckyCakeTexts(t));
    setPermission(answer);
    if (answer === 'granted') save(true);
  }, [save, t]);

  const onChange = useCallback(
    (next: boolean) => {
      if (!next) {
        save(false);
        return;
      }
      turnOn().catch(() => {
        // No prompt could be shown (or settings could not open): the switch simply stays off.
      });
    },
    [save, turnOn],
  );

  return {
    // Until the permission is read, show the stored choice rather than flicker off.
    on: enabled && (permission === null || permission === 'granted'),
    blocked: permission === 'blocked',
    onChange,
  };
}

/** "8:00 AM", "08:00"…: the morning hour in the app language, for the Me row. */
export function luckyCakeTimeLabel(language: string): string {
  return new Date(2000, 0, 1, LUCKY_CAKE_HOUR, 0).toLocaleTimeString(language, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import type { CivilDate } from '@/engine';
import { LUCKY_CAKE_ACTION_OPEN } from './luckyCakeNotifications';
import { LUCKY_CAKE_ID_PREFIX, luckyCakeDayOfUrl } from './luckyCakePlan';

/** A tap on a morning lucky cake, waiting to open its page. */
export interface LuckyCakeTap {
  /** Tells one tap from another, so each opens its page once. */
  readonly key: string;
  /** The notification, dismissed once its page opens (a tap on the button leaves it up on Android). */
  readonly identifier: string;
  readonly day: CivilDate;
}

/**
 * The day a tap on this feature's notification (or its "See the tip" button) asks to open, or null
 * for anything else: another notification, another action, a link that is not a lucky cake page.
 */
export function luckyCakeTapOf(response: Notifications.NotificationResponse | null | undefined): LuckyCakeTap | null {
  if (!response) return null;
  const { actionIdentifier, notification } = response;
  if (actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER && actionIdentifier !== LUCKY_CAKE_ACTION_OPEN) {
    return null;
  }
  const { identifier, content } = notification.request;
  if (!identifier.startsWith(LUCKY_CAKE_ID_PREFIX)) return null;
  const day = luckyCakeDayOfUrl(content.data?.url);
  if (day === null) return null;
  return { key: `${identifier}|${actionIdentifier}|${notification.date}`, identifier, day };
}

const supported = (): boolean => Platform.OS === 'android' || Platform.OS === 'ios';

function lastTap(): LuckyCakeTap | null {
  if (!supported()) return null;
  try {
    return luckyCakeTapOf(Notifications.getLastNotificationResponse());
  } catch {
    return null;
  }
}

/**
 * Opens a morning's page when the owner taps the notification or its button: the tap that started
 * the app, and any tap while it runs. Waits until [active] (the splash is over and onboarding is
 * done), so the page opens on top of the main app. Mount once, at the app root.
 */
export function useLuckyCakeOpen(active: boolean, open: (day: CivilDate) => void): void {
  const [tap, setTap] = useState<LuckyCakeTap | null>(lastTap);
  const opened = useRef(new Set<string>());
  const latestOpen = useRef(open);
  useEffect(() => {
    latestOpen.current = open;
  });

  useEffect(() => {
    if (!supported()) return;
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const next = luckyCakeTapOf(response);
      if (next !== null) setTap(next);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!active || tap === null || opened.current.has(tap.key)) return;
    opened.current.add(tap.key);
    // Read: a later start (or a JS reload) must not open it again.
    Notifications.clearLastNotificationResponse();
    Notifications.dismissNotificationAsync(tap.identifier).catch(() => undefined);
    latestOpen.current(tap.day);
  }, [active, tap]);
}

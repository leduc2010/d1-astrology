import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Helpers, StringKey } from '@/i18n';
import { luckyCakeAttachmentUri } from './luckyCakePicture';
import {
  LUCKY_CAKE_ID_PREFIX,
  luckyCakeTodayId,
  luckyCakeUrl,
  planLuckyCakeMornings,
  type LuckyCakeMorning,
} from './luckyCakePlan';

/** Android channel of the morning lucky cake; the owner can tune or silence it in system settings. */
export const LUCKY_CAKE_CHANNEL_ID = 'lucky-cake';
/** The notification category carrying the "See the tip" button. */
export const LUCKY_CAKE_CATEGORY_ID = 'lucky-cake';
/** The button's action; a tap on it, like a tap on the notification, opens that day's page. */
export const LUCKY_CAKE_ACTION_OPEN = 'lucky-cake-open';
/**
 * Android drawable shown when the notification is expanded: put in by `plugins/withLuckyCakePicture`,
 * drawn by the expo-notifications patch from `data.androidBigPicture`.
 */
export const LUCKY_CAKE_ANDROID_PICTURE = 'lucky_cake_picture';

/** Whether the app may post notifications: allowed, may still be asked, or refused for good. */
export type LuckyCakePermission = 'granted' | 'askable' | 'blocked';

/** The texts a sync needs, already in the app language. Lines only: nothing about the owner. */
export interface LuckyCakeTexts {
  readonly title: string;
  readonly channelName: string;
  readonly channelDescription: string;
  /** The notification's button. */
  readonly openAction: string;
  readonly line: (key: StringKey) => string;
}

export function luckyCakeTexts(t: Pick<Helpers, 'tf'>): LuckyCakeTexts {
  return Object.freeze({
    title: t.tf('lucky_cake_title'),
    channelName: t.tf('lucky_cake_channel_name'),
    channelDescription: t.tf('lucky_cake_channel_description'),
    openAction: t.tf('lucky_cake_action_open'),
    line: (key: StringKey) => t.tf(key),
  });
}

/** Local notifications do not exist on web; everywhere else they do (Expo Go on Android included). */
const supported = (): boolean => Platform.OS !== 'web';

function permissionOf(status: Notifications.NotificationPermissionsStatus): LuckyCakePermission {
  if (status.granted) return 'granted';
  const ios = status.ios?.status;
  if (
    ios === IosAuthorizationStatus.AUTHORIZED ||
    ios === IosAuthorizationStatus.PROVISIONAL ||
    ios === IosAuthorizationStatus.EPHEMERAL
  ) {
    return 'granted';
  }
  return status.canAskAgain ? 'askable' : 'blocked';
}

/** The current answer, without asking. */
export async function readLuckyCakePermission(): Promise<LuckyCakePermission> {
  if (!supported()) return 'blocked';
  return permissionOf(await Notifications.getPermissionsAsync());
}

/** Android 8+ needs the channel, and Android 13 only shows the permission prompt once one exists. */
async function ensureChannel(texts: Pick<LuckyCakeTexts, 'channelName' | 'channelDescription'>): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(LUCKY_CAKE_CHANNEL_ID, {
    name: texts.channelName,
    description: texts.channelDescription,
    importance: AndroidImportance.DEFAULT,
    showBadge: false,
  });
}

export interface LuckyCakePermissionOptions {
  /**
   * Also open Android's "Alarms & reminders" page when it is not allowed yet. True when the owner
   * taps the switch; the one ask after onboarding skips it, so no settings page opens by itself.
   */
  readonly exactAlarms?: boolean;
}

/**
 * Asks the system once if it still may: when the owner turns the lucky cake on, and once after
 * onboarding (it is on by default). A refusal is kept: nothing asks again on its own.
 */
export async function requestLuckyCakePermission(
  texts: Pick<LuckyCakeTexts, 'channelName' | 'channelDescription'>,
  { exactAlarms = true }: LuckyCakePermissionOptions = {},
): Promise<LuckyCakePermission> {
  if (!supported()) return 'blocked';
  await ensureChannel(texts);
  const current = await readLuckyCakePermission();
  const answer =
    current === 'askable'
      ? permissionOf(
          await Notifications.requestPermissionsAsync({
            ios: { allowAlert: true, allowSound: true, allowBadge: false },
          }),
        )
      : current;
  if (answer === 'granted' && exactAlarms) await askExactAlarms();
  return answer;
}

/**
 * Android 12+: without "Alarms & reminders" the mornings are inexact alarms the system may hold up
 * to an hour (Android 14+ denies it by default). Opens that settings page if it is not allowed yet
 * and resolves when the owner comes back. Optional: a failure leaves the mornings inexact.
 */
async function askExactAlarms(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    const exact = await Notifications.getExactAlarmPermissionsAsync();
    if (exact.granted) return;
    await Notifications.requestExactAlarmPermissionsAsync();
  } catch {
    // Settings page unavailable: the mornings stay inexact, notifications still work.
  }
}

/** A lucky cake that arrives while the app is open still shows, quietly. Set once at start-up. */
export function configureLuckyCakeHandler(): void {
  if (!supported()) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Cancels this feature's booked mornings, except the ids in [keep]. */
async function cancelOwn(keep: ReadonlySet<string> = new Set()): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .map((request) => request.identifier)
      .filter((id) => id.startsWith(LUCKY_CAKE_ID_PREFIX) && !keep.has(id))
      .map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

export interface LuckyCakeSync {
  readonly enabled: boolean;
  readonly texts: LuckyCakeTexts;
  readonly now: Date;
}

/**
 * Books before it cancels: booking an id that already exists replaces it, so a sync cut short (the
 * app killed right after a resume) leaves the old mornings in place rather than none. Bookings are
 * absolute times: after a time-zone change the old 08:00 stands until the next start or resume.
 */
async function runSync({ enabled, texts, now }: LuckyCakeSync): Promise<number> {
  if (!supported()) return 0;
  if (!enabled || (await readLuckyCakePermission()) !== 'granted') {
    await cancelOwn();
    return 0;
  }
  await ensureChannel(texts);
  await ensureCategory(texts);
  const mornings = planLuckyCakeMornings(now);
  await bookMornings(mornings, texts);
  // Today's morning is kept even once 08:00 has passed: without exact alarms Android may deliver it
  // up to an hour late, and opening the app in that hour must not cancel it.
  await cancelOwn(new Set([luckyCakeTodayId(now), ...mornings.map((morning) => morning.id)]));
  return mornings.length;
}

/** The "See the tip" button, set again on each sync so it follows the app language. */
async function ensureCategory(texts: Pick<LuckyCakeTexts, 'openAction'>): Promise<void> {
  await Notifications.setNotificationCategoryAsync(LUCKY_CAKE_CATEGORY_ID, [
    { identifier: LUCKY_CAKE_ACTION_OPEN, buttonTitle: texts.openAction, options: { opensAppToForeground: true } },
  ]);
}

/**
 * What one morning shows: the line, the picture (Android: the drawable named in the data; iOS: a
 * file attachment) and the button; `data.url` is the page a tap opens.
 */
async function morningContent(
  morning: LuckyCakeMorning,
  texts: LuckyCakeTexts,
): Promise<Notifications.NotificationContentInput> {
  const content: Notifications.NotificationContentInput = {
    title: texts.title,
    body: texts.line(morning.lineKey),
    categoryIdentifier: LUCKY_CAKE_CATEGORY_ID,
    data: {
      url: luckyCakeUrl(morning.day),
      ...(Platform.OS === 'android' ? { androidBigPicture: LUCKY_CAKE_ANDROID_PICTURE } : {}),
    },
  };
  if (Platform.OS !== 'ios') return content;
  const picture = await luckyCakeAttachmentUri(morning.id);
  if (picture === null) return content;
  return {
    ...content,
    attachments: [{ identifier: 'lucky-cake', url: picture, type: null, typeHint: 'public.jpeg' }],
  };
}

async function bookMornings(mornings: readonly LuckyCakeMorning[], texts: LuckyCakeTexts): Promise<void> {
  for (const morning of mornings) {
    await Notifications.scheduleNotificationAsync({
      identifier: morning.id,
      content: await morningContent(morning, texts),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: morning.date,
        channelId: LUCKY_CAKE_CHANNEL_ID,
      },
    });
  }
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Books the next mornings again (new language, new window) or clears them when the lucky cake is
 * off or notifications are not allowed. Only touches this feature's own ids. Syncs run one at a
 * time, so a resume and a settings change never interleave. Resolves to the number booked.
 */
export function syncLuckyCake(sync: LuckyCakeSync): Promise<number> {
  const run = queue.then(() => runSync(sync));
  queue = run.catch(() => undefined);
  return run;
}

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AskAiError, useMembership, type VedicReadingRepository } from '@/core/data';
import type { AdPlacement } from '@/core/model';
import { useAdPlacements, useResumedOnly } from '@/core/ui';
import { OrtusButton, OrtusColors as c, OrtusCard, OrtusSpacing, OrtusSpinner, OrtusText } from '@/designsystem';
import { useT } from '@/i18n';

/**
 * AI readings written once by the proxy and kept on the device, shared by the Vedic page and the
 * match page (RN-only). A feature supplies its kinds, which of them a rewarded ad unlocks, its
 * storage keys and how to write one; this module streams, keeps, unlocks and shows them.
 */

/** Readings and unlocks kept on the device; the Vedic and match stores share this shape. */
export type ReadingStore = VedicReadingRepository;

/** Streams a reading to [onText]; rejects like `AskAi.ask`. */
export type ReadingWriter = (onText: (chunk: string) => void, signal: AbortSignal) => Promise<void>;

export type ReadingState =
  | { readonly status: 'loading' }
  | { readonly status: 'writing'; readonly text: string }
  | { readonly status: 'done'; readonly text: string }
  | { readonly status: 'offline' }
  /** Not unlocked or no consent yet (e.g. opened by a link): open it from its list. */
  | { readonly status: 'locked' }
  | { readonly status: 'failed'; readonly busy: boolean };

/** What must hold before a reading is written (a kept one always opens). */
export type ReadingGate = {
  /** The owner agreed to send this kind of summary. */
  readonly consent: boolean;
  /** Where its rewarded-ad unlock is kept; null for a free reading. */
  readonly unlockKey: string | null;
  readonly premium: boolean;
};

/**
 * One reading: the kept text under [key] when there is one, otherwise written by [write] (streamed)
 * and kept once complete. Without a writer (a build with no proxy) it is offline. [retry] starts
 * again after a failure. [write] must be stable for the same reading (memoise it).
 */
export function useStoredReading(
  store: ReadingStore,
  key: string,
  write: ReadingWriter | null,
  gate: ReadingGate,
): { state: ReadingState; retry: () => void } {
  const { consent, unlockKey, premium } = gate;
  const [state, setState] = useState<ReadingState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    void (async () => {
      const kept = await store.reading(key);
      if (!alive) return;
      if (kept !== null) {
        setState({ status: 'done', text: kept });
        return;
      }
      if (write === null) {
        setState({ status: 'offline' });
        return;
      }
      const unlocked = unlockKey === null || premium || (await store.isUnlocked(unlockKey));
      if (!alive) return;
      if (!consent || !unlocked) {
        setState({ status: 'locked' });
        return;
      }
      let text = '';
      setState({ status: 'writing', text });
      try {
        await write((chunk) => {
          text += chunk;
          if (alive) setState({ status: 'writing', text });
        }, controller.signal);
        if (!alive) return;
        if (text.trim() === '') {
          setState({ status: 'failed', busy: false });
          return;
        }
        await store.saveReading(key, text);
        if (alive) setState({ status: 'done', text });
      } catch (e) {
        if (alive) setState({ status: 'failed', busy: e instanceof AskAiError && e.failure === 'busy' });
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [store, key, write, attempt, consent, unlockKey, premium]);
  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { state, retry };
}

export type ReadingAccess = { readonly unlocked: boolean; readonly saved: boolean };

/** How a feature names its readings in the store. */
export type ReadingKeys<K extends string> = {
  readonly kinds: readonly K[];
  /** Kinds a rewarded ad (or Premium) unlocks; the others are free. */
  readonly paid: ReadonlySet<K>;
  /** Where the text of [kind] is kept (follows the language and prompt version). */
  readonly readingKey: (kind: K) => string;
  /** Where the unlock of [kind] is kept (follows the chart or pair only). */
  readonly unlockKey: (kind: K) => string;
};

/** Whether each reading is unlocked and already written; refreshes on [version]. */
export function useReadingAccess<K extends string>(
  store: ReadingStore,
  keys: ReadingKeys<K>,
  version: number,
): ReadonlyMap<K, ReadingAccess> {
  const [access, setAccess] = useState<ReadonlyMap<K, ReadingAccess>>(new Map());
  useEffect(() => {
    let alive = true;
    void Promise.all(
      keys.kinds.map(async (kind) => {
        const [unlocked, saved] = await Promise.all([
          keys.paid.has(kind) ? store.isUnlocked(keys.unlockKey(kind)) : Promise.resolve(true),
          store.reading(keys.readingKey(kind)).then((r) => r !== null),
        ]);
        return [kind, { unlocked, saved }] as const;
      }),
    ).then((entries) => {
      if (alive) setAccess(new Map(entries));
    });
    return () => {
      alive = false;
    };
  }, [store, keys, version]);
  return access;
}

export type ReadingsOpener<K extends string> = {
  readonly access: ReadonlyMap<K, ReadingAccess>;
  readonly premium: boolean;
  /** Shown under the list after an ad that did not finish. */
  readonly notice: string | null;
  /** The kind waiting for the AI consent, if any (show `AiConsentSheet`). */
  readonly consentFor: K | null;
  readonly open: (kind: K) => void;
  readonly acceptConsent: () => void;
  readonly dismissConsent: () => void;
};

export type ReadingsOpenerOptions<K extends string> = {
  readonly store: ReadingStore;
  readonly keys: ReadingKeys<K>;
  /** False in a build with no proxy: no consent is asked, the reading page says it is offline. */
  readonly online: boolean;
  /** Whether the owner agreed to send this feature's summary, and how to record that they do. */
  readonly consent: { readonly granted: boolean; readonly grant: () => Promise<void> };
  readonly placement: AdPlacement;
  readonly showAd: () => Promise<boolean>;
  readonly adFailedText: string;
  readonly navigate: (kind: K) => void;
};

/**
 * Opening a reading: ask for the AI consent first (when the build has a proxy), then, for a paid
 * reading not yet unlocked, show a rewarded ad and keep the unlock. Premium, a reading already kept,
 * or the rewarded placement being off (remote config, no consent) open it straight away.
 */
export function useReadingsOpener<K extends string>(o: ReadingsOpenerOptions<K>): ReadingsOpener<K> {
  const premium = useMembership().kind === 'premium';
  const rewardOn = useAdPlacements().has(o.placement);
  const [version, setVersion] = useState(0);
  const access = useReadingAccess(o.store, o.keys, version);
  const [consentFor, setConsentFor] = useState<K | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // A ref, not state: two taps in one frame must not start two ads.
  const busy = useRef(false);
  const go = useResumedOnly(o.navigate);
  // Coming back from a reading turns "Unlocked" into "Saved".
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));

  const proceed = async (kind: K) => {
    setNotice(null);
    const a = access.get(kind);
    if (o.keys.paid.has(kind) && !premium && !a?.unlocked && !a?.saved) {
      if (rewardOn) {
        busy.current = true;
        const earned = await o.showAd().catch(() => false);
        busy.current = false;
        if (!earned) {
          setNotice(o.adFailedText);
          return;
        }
      }
      await o.store.unlock(o.keys.unlockKey(kind));
      setVersion((v) => v + 1);
    }
    go(kind);
  };

  const open = (kind: K) => {
    // Until the store has answered, a locked or saved reading cannot be told apart.
    if (busy.current || access.size === 0) return;
    const saved = access.get(kind)?.saved ?? false;
    if (o.online && !o.consent.granted && !saved) {
      setConsentFor(kind);
      return;
    }
    void proceed(kind);
  };

  return useMemo(
    () => ({
      access,
      premium,
      notice,
      consentFor,
      open,
      acceptConsent: () => {
        const kind = consentFor;
        setConsentFor(null);
        void o.consent.grant().then(() => (kind ? proceed(kind) : undefined));
      },
      dismissConsent: () => setConsentFor(null),
    }),
    // open/proceed close over the values listed; they are rebuilt with them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [access, premium, notice, consentFor, rewardOn, o.online, o.keys, o.consent.granted],
  );
}

/** A reading's text as blocks: "## " lines are headings, the rest paragraphs; stray Markdown removed. */
export function readingBlocks(text: string): readonly { readonly heading: boolean; readonly text: string }[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => {
      const heading = /^#{1,6}\s+/.test(line);
      const clean = line
        .replace(/^#{1,6}\s+/, '')
        .replace(/\*\*|__|`/g, '')
        .replace(/^[-*]\s+/, '• ');
      return { heading, text: clean };
    });
}

/** The reading as it arrives: a spinner, then headings and paragraphs; offline and failure notices. */
export function ReadingView({ state, onRetry }: { state: ReadingState; onRetry: () => void }) {
  const t = useT();
  switch (state.status) {
    case 'loading':
      return <Waiting text={t.tf('vedic_reading_writing')} />;
    case 'offline':
      return (
        <OrtusCard>
          <OrtusText variant="body" color={c.textBody}>
            {t.tf('vedic_reading_offline')}
          </OrtusText>
        </OrtusCard>
      );
    case 'locked':
      return (
        <OrtusCard>
          <OrtusText variant="body" color={c.textBody}>
            {t.tf('ai_reading_locked')}
          </OrtusText>
        </OrtusCard>
      );
    case 'failed':
      return (
        <OrtusCard gap={OrtusSpacing.sm}>
          <OrtusText variant="body" color={c.textBody}>
            {t.tf(state.busy ? 'vedic_reading_busy' : 'vedic_reading_failed')}
          </OrtusText>
          <OrtusButton text={t.tf('vedic_reading_retry')} onPress={onRetry} />
        </OrtusCard>
      );
    case 'writing':
    case 'done':
      return (
        <OrtusCard gap={OrtusSpacing.sm}>
          {state.text === '' ? <Waiting text={t.tf('vedic_reading_writing')} /> : null}
          {readingBlocks(state.text).map((b, i) =>
            b.heading ? (
              <OrtusText key={i} variant="subtitle" color={c.accentLight} style={i > 0 ? styles.heading : null}>
                {b.text}
              </OrtusText>
            ) : (
              <OrtusText key={i} variant="body" color={c.textBody}>
                {b.text}
              </OrtusText>
            ),
          )}
          {state.status === 'writing' && state.text !== '' ? <OrtusSpinner /> : null}
        </OrtusCard>
      );
  }
}

function Waiting({ text }: { text: string }) {
  return (
    <View style={styles.waiting}>
      <OrtusSpinner />
      <OrtusText variant="caption" color={c.textSecondary}>
        {text}
      </OrtusText>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: OrtusSpacing.sm },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.sm, paddingVertical: OrtusSpacing.md },
});

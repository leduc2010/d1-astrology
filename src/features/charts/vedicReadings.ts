import { useMemo } from 'react';

import type { VedicAi, VedicReadingKind, VedicReadingRepository } from '@/core/data';
import {
  useStoredReading,
  type ReadingGate,
  type ReadingKeys,
  type ReadingState,
  type ReadingWriter,
} from '@/features/ai/storedReadings';

export { readingBlocks, type ReadingAccess, type ReadingState } from '@/features/ai/storedReadings';

/** The AI readings of the Vedic page, in the order shown. RN-only. */
export const VEDIC_READINGS: readonly VedicReadingKind[] = ['overview', 'nakshatra', 'love', 'career', 'karma'];

/** Readings that need a rewarded ad (or Premium) once per chart; the others are free. */
export const PAID_READINGS: ReadonlySet<VedicReadingKind> = new Set(['love', 'career', 'karma']);

/** Bump when the prompts change enough that kept readings should be written again. */
export const VEDIC_PROMPT_VERSION = 1;

export const vedicReadingKey = (chartId: string, kind: VedicReadingKind, language: string): string =>
  `${chartId}:${kind}:${language}:v${VEDIC_PROMPT_VERSION}`;

/** Unlocks follow the chart, not the language or the prompt version. */
export const vedicUnlockKey = (chartId: string, kind: VedicReadingKind): string => `${chartId}:${kind}`;

/** The store keys of one chart's readings in [language]. */
export const vedicReadingKeys = (chartId: string, language: string): ReadingKeys<VedicReadingKind> => ({
  kinds: VEDIC_READINGS,
  paid: PAID_READINGS,
  readingKey: (kind) => vedicReadingKey(chartId, kind, language),
  unlockKey: (kind) => vedicUnlockKey(chartId, kind),
});

/**
 * One Vedic reading: the kept text when there is one, otherwise written by [ai] (streamed) and kept
 * once complete. Without [ai] (a build with no proxy) it is offline.
 */
export function useVedicReading(
  ai: VedicAi | null,
  repo: VedicReadingRepository,
  kind: VedicReadingKind,
  language: string,
  chartId: string,
  facts: string,
  access: { readonly consent: boolean; readonly premium: boolean },
): { state: ReadingState; retry: () => void } {
  const write = useMemo<ReadingWriter | null>(
    () => (ai === null ? null : (onText, signal) => ai.readVedic({ kind, language, chart: facts }, onText, signal)),
    [ai, kind, language, facts],
  );
  const gate: ReadingGate = {
    consent: access.consent,
    unlockKey: PAID_READINGS.has(kind) ? vedicUnlockKey(chartId, kind) : null,
    premium: access.premium,
  };
  return useStoredReading(repo, vedicReadingKey(chartId, kind, language), write, gate);
}

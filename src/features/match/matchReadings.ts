import { useMemo } from 'react';

import { useSettings, type MatchAi, type MatchReadingKind, type VedicReadingRepository } from '@/core/data';
import type { Relationship } from '@/core/model';
import { useStoredReading, type ReadingKeys, type ReadingState, type ReadingWriter } from '@/features/ai/storedReadings';
import type { StringKey } from '@/i18n';

import { matchBond } from './matchFacts';
import { isRomantic } from './matchReading';

/** The AI readings of a pair, in the order shown. RN-only (P13). */
export const MATCH_READINGS: readonly MatchReadingKind[] = ['portrait', 'love', 'conflict', 'future'];

/** Readings a rewarded ad (or Premium) unlocks once per pair; the portrait is free. */
export const PAID_MATCH_READINGS: ReadonlySet<MatchReadingKind> = new Set(['love', 'conflict', 'future']);

/** Bump when the prompts change enough that kept readings should be written again. */
export const MATCH_PROMPT_VERSION = 1;

export const isMatchReadingKind = (kind: string): kind is MatchReadingKind =>
  (MATCH_READINGS as readonly string[]).includes(kind);

export const matchReadingKey = (pairId: string, kind: MatchReadingKind, language: string): string =>
  `${pairId}:${kind}:${language}:v${MATCH_PROMPT_VERSION}`;

/** Unlocks follow the pair's findings, not the language or the prompt version. */
export const matchUnlockKey = (pairId: string, kind: MatchReadingKind): string => `${pairId}:${kind}`;

export const matchReadingKeys = (pairId: string, language: string): ReadingKeys<MatchReadingKind> => ({
  kinds: MATCH_READINGS,
  paid: PAID_MATCH_READINGS,
  readingKey: (kind) => matchReadingKey(pairId, kind, language),
  unlockKey: (kind) => matchUnlockKey(pairId, kind),
});

const TITLES: Readonly<Record<MatchReadingKind, readonly [StringKey, StringKey]>> = {
  portrait: ['match_reading_portrait_title', 'match_reading_portrait_title'],
  love: ['match_reading_love_title', 'match_reading_love_title_other'],
  conflict: ['match_reading_conflict_title', 'match_reading_conflict_title'],
  future: ['match_reading_future_title', 'match_reading_future_title'],
};

const SUBTITLES: Readonly<Record<MatchReadingKind, readonly [StringKey, StringKey]>> = {
  portrait: ['match_reading_portrait_subtitle', 'match_reading_portrait_subtitle'],
  love: ['match_reading_love_subtitle', 'match_reading_love_subtitle_other'],
  conflict: ['match_reading_conflict_subtitle', 'match_reading_conflict_subtitle'],
  future: ['match_reading_future_subtitle', 'match_reading_future_subtitle_other'],
};

export const matchReadingTitleKey = (kind: MatchReadingKind, r: Relationship): StringKey => TITLES[kind][isRomantic(r) ? 0 : 1];

export const matchReadingSubtitleKey = (kind: MatchReadingKind, r: Relationship): StringKey =>
  SUBTITLES[kind][isRomantic(r) ? 0 : 1];

/** Match readings send the other person's chart too: both the AI and the match consent must hold. */
export function useMatchAiConsent(): boolean {
  const settings = useSettings();
  return (settings?.aiConsent ?? false) && (settings?.matchAiConsent ?? false);
}

/**
 * One match reading: the kept text when there is one, otherwise written by [ai] (streamed) and kept
 * once complete. Without [ai] (a build with no proxy) it is offline.
 */
export function useMatchReading(
  ai: MatchAi | null,
  store: VedicReadingRepository,
  kind: MatchReadingKind,
  language: string,
  relationship: Relationship,
  pairId: string,
  facts: string,
  access: { readonly consent: boolean; readonly premium: boolean },
): { state: ReadingState; retry: () => void } {
  const write = useMemo<ReadingWriter | null>(
    () =>
      ai === null
        ? null
        : (onText, signal) => ai.readMatch({ kind, language, relationship: matchBond(relationship), facts }, onText, signal),
    [ai, kind, language, relationship, facts],
  );
  return useStoredReading(store, matchReadingKey(pairId, kind, language), write, {
    consent: access.consent,
    unlockKey: PAID_MATCH_READINGS.has(kind) ? matchUnlockKey(pairId, kind) : null,
    premium: access.premium,
  });
}

import { useCallback, useEffect, useState } from 'react';

import {
  AskAiError,
  type VedicAi,
  type VedicReadingKind,
  type VedicReadingRepository,
} from '@/core/data';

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

export type ReadingAccess = { readonly unlocked: boolean; readonly saved: boolean };

/** Whether each reading of [chartId] is unlocked and already written in [language]; refreshes on [version]. */
export function useReadingAccess(
  repo: VedicReadingRepository,
  chartId: string,
  language: string,
  version: number,
): ReadonlyMap<VedicReadingKind, ReadingAccess> {
  const [access, setAccess] = useState<ReadonlyMap<VedicReadingKind, ReadingAccess>>(new Map());
  useEffect(() => {
    let alive = true;
    void Promise.all(
      VEDIC_READINGS.map(async (kind) => {
        const [unlocked, saved] = await Promise.all([
          PAID_READINGS.has(kind) ? repo.isUnlocked(vedicUnlockKey(chartId, kind)) : Promise.resolve(true),
          repo.reading(vedicReadingKey(chartId, kind, language)).then((r) => r !== null),
        ]);
        return [kind, { unlocked, saved }] as const;
      }),
    ).then((entries) => {
      if (alive) setAccess(new Map(entries));
    });
    return () => {
      alive = false;
    };
  }, [repo, chartId, language, version]);
  return access;
}

export type ReadingState =
  | { readonly status: 'loading' }
  | { readonly status: 'writing'; readonly text: string }
  | { readonly status: 'done'; readonly text: string }
  | { readonly status: 'offline' }
  | { readonly status: 'failed'; readonly busy: boolean };

/**
 * One reading: the kept text when there is one, otherwise written by [ai] (streamed) and kept once
 * complete. Without [ai] (a build with no proxy) it is offline. [retry] starts again after a failure.
 */
export function useVedicReading(
  ai: VedicAi | null,
  repo: VedicReadingRepository,
  kind: VedicReadingKind,
  language: string,
  chartId: string,
  facts: string,
): { state: ReadingState; retry: () => void } {
  const [state, setState] = useState<ReadingState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const key = vedicReadingKey(chartId, kind, language);
    const controller = new AbortController();
    let alive = true;
    void (async () => {
      const kept = await repo.reading(key);
      if (!alive) return;
      if (kept !== null) {
        setState({ status: 'done', text: kept });
        return;
      }
      if (ai === null) {
        setState({ status: 'offline' });
        return;
      }
      let text = '';
      setState({ status: 'writing', text });
      try {
        await ai.readVedic({ kind, language, chart: facts }, (chunk) => {
          text += chunk;
          if (alive) setState({ status: 'writing', text });
        }, controller.signal);
        if (!alive) return;
        if (text.trim() === '') {
          setState({ status: 'failed', busy: false });
          return;
        }
        await repo.saveReading(key, text);
        if (alive) setState({ status: 'done', text });
      } catch (e) {
        if (alive) setState({ status: 'failed', busy: e instanceof AskAiError && e.failure === 'busy' });
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [ai, repo, kind, language, chartId, facts, attempt]);
  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { state, retry };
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

import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AskAiError, createVedicReadingRepository, type VedicAi, type VedicReadingKind } from '@/core/data';
import { MemoryKeyValueStore } from '@/core/data/storage/keyValueStore';
import { Gender } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { civilDate } from '@/engine';

import { chartsOf } from '../model/chartsModel';
import { vedicChartFacts, vedicChartId } from '../vedicChartFacts';
import { readingBlocks, useVedicReading, vedicReadingKey, vedicUnlockKey, type ReadingState } from '../vedicReadings';

const today = civilDate(2026, 11, 30);
const vedicOf = (p = TestProfiles.owner) => chartsOf(p, today)!.vedic;

describe('Vedic chart facts', () => {
  test('carry the chart but never the name, place, date or clock time', () => {
    const facts = vedicChartFacts(vedicOf(), Gender.FEMALE);
    expect(facts).toMatch(/D1 lagna: \w+ \d+°/);
    expect(facts).toMatch(/Darakaraka \(DK\)/);
    expect(facts).toMatch(/Upapada lagna \(UL\)/);
    expect(facts).toMatch(/Vimshottari dasha now: \w+ mahadasha \d{4}–\d{4}/);
    expect(facts).toMatch(/^D9 lagna: /m);
    expect(facts).toMatch(/^D10 lagna: /m);
    expect(facts).toMatch(/Doshas present: /);
    const owner = TestProfiles.owner;
    expect(facts).not.toContain(owner.name);
    expect(facts).not.toMatch(/Hà Nội|Hanoi/i);
    expect(facts).not.toContain('1990');
    expect(facts).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    expect(facts.length).toBeLessThan(8000);
  });

  test('without a birth time the houses are counted from the Moon', () => {
    const facts = vedicChartFacts(vedicOf(TestProfiles.other), Gender.MALE);
    expect(facts).toMatch(/Exact birth time: no/);
    expect(facts).toMatch(/Chandra lagna/);
    expect(facts).not.toMatch(/Upapada/);
  });

  test('the chart id is stable and differs between charts', () => {
    expect(vedicChartId(vedicOf())).toBe(vedicChartId(vedicOf()));
    expect(vedicChartId(vedicOf())).not.toBe(vedicChartId(vedicOf(TestProfiles.other)));
  });
});

describe('readingBlocks', () => {
  test('turns "## " lines into headings and strips stray Markdown', () => {
    expect(readingBlocks('## Tổng quan\n\n**Bạn** là người…\n- điểm mạnh')).toEqual([
      { heading: true, text: 'Tổng quan' },
      { heading: false, text: 'Bạn là người…' },
      { heading: false, text: '• điểm mạnh' },
    ]);
  });
});

type ProbeProps = {
  ai: VedicAi | null;
  repo: ReturnType<typeof createVedicReadingRepository>;
  kind?: VedicReadingKind;
  consent?: boolean;
  premium?: boolean;
};

function Probe({ ai, repo, kind = 'overview', consent = true, premium = false }: ProbeProps) {
  const { state } = useVedicReading(ai, repo, kind, 'vi', 'chart1', 'facts', { consent, premium });
  return <Text testID="state">{JSON.stringify(state satisfies ReadingState)}</Text>;
}

const stateOf = () => JSON.parse(String(screen.getByTestId('state').props.children)) as ReadingState;

describe('useVedicReading', () => {
  test('streams a new reading, then keeps it', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    const ai: VedicAi = {
      readVedic: async (_req, onText) => {
        onText('## A\n');
        onText('Text');
      },
    };
    await render(<Probe ai={ai} repo={repo} />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'done', text: '## A\nText' });
    expect(await repo.reading(vedicReadingKey('chart1', 'overview', 'vi'))).toBe('## A\nText');
  });

  test('a kept reading opens without calling the AI', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    await repo.saveReading(vedicReadingKey('chart1', 'overview', 'vi'), 'kept');
    const readVedic = jest.fn();
    await render(<Probe ai={{ readVedic }} repo={repo} />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'done', text: 'kept' });
    expect(readVedic).not.toHaveBeenCalled();
  });

  test('offline without a proxy; busy and failed are told apart and nothing is kept', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    await render(<Probe ai={null} repo={repo} />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'offline' });

    const busy: VedicAi = { readVedic: async () => Promise.reject(new AskAiError('busy')) };
    await screen.rerender(<Probe ai={busy} repo={repo} />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'failed', busy: true });
    expect(await repo.reading(vedicReadingKey('chart1', 'overview', 'vi'))).toBeNull();
  });

  test('a link straight to a reading writes nothing without consent, or a paid one without its unlock', async () => {
    const repo = createVedicReadingRepository(new MemoryKeyValueStore());
    const readVedic = jest.fn(async () => undefined);
    await render(<Probe ai={{ readVedic }} repo={repo} consent={false} />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'locked' });

    await screen.rerender(<Probe ai={{ readVedic }} repo={repo} kind="love" />);
    await act(async () => {});
    expect(stateOf()).toEqual({ status: 'locked' });
    expect(readVedic).not.toHaveBeenCalled();

    // Premium, or the unlock an ad left behind, opens it.
    await screen.rerender(<Probe ai={{ readVedic }} repo={repo} kind="love" premium />);
    await act(async () => {});
    expect(readVedic).toHaveBeenCalledTimes(1);
    await repo.unlock(vedicUnlockKey('chart1', 'career'));
    await screen.rerender(<Probe ai={{ readVedic }} repo={repo} kind="career" />);
    await act(async () => {});
    expect(readVedic).toHaveBeenCalledTimes(2);
  });
});

import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AskAiError, createVedicReadingRepository, type VedicAi } from '@/core/data';
import { MemoryKeyValueStore } from '@/core/data/storage/keyValueStore';
import { Gender } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { civilDate } from '@/engine';

import { chartsOf } from '../model/chartsModel';
import { vedicChartFacts, vedicChartId } from '../vedicChartFacts';
import { readingBlocks, useVedicReading, vedicReadingKey, type ReadingState } from '../vedicReadings';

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

function Probe({ ai, repo }: { ai: VedicAi | null; repo: ReturnType<typeof createVedicReadingRepository> }) {
  const { state } = useVedicReading(ai, repo, 'overview', 'vi', 'chart1', 'facts');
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
});

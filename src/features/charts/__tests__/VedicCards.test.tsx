import { fireEvent, render, screen } from '@testing-library/react-native';

import { VedicChartStyle } from '@/core/model';
import { TestProfiles } from '@/core/testing';
import { DesignSystemProvider } from '@/designsystem';
import { civilDate, Graha, Karaka } from '@/engine';
import { STRING_KEYS } from '@/i18n/generated/keys';
import { i18n } from '@/i18n/instance';

import { VedicChartCard, VedicDashaCard, VedicGrahasCard, VedicMarksCard, VedicNakshatraCard } from '../components/VedicCards';
import { chartsOf } from '../model/chartsModel';
import type { VedicView } from '../model/chartViews';

const today = civilDate(2026, 11, 27);

function vedicOf(profile = TestProfiles.owner): VedicView {
  const charts = chartsOf(profile, today);
  if (!charts) throw new Error('no charts');
  return charts.vedic;
}

const wrap = (node: React.ReactNode) => <DesignSystemProvider reducedMotion>{node}</DesignSystemProvider>;

beforeAll(() => i18n.changeLanguage('en'));

describe('Vedic cards (made-up owner: 1990-05-15 12:00, Hà Nội)', () => {
  test('the chart card switches style through the chips and shows the varga hint', async () => {
    const onStyle = jest.fn();
    await render(wrap(<VedicChartCard vedic={vedicOf()} chartStyle={VedicChartStyle.NORTH} onChartStyle={onStyle} />));
    expect(screen.getByText(/Birth chart: the body and the life you live\./)).toBeTruthy();
    await fireEvent.press(screen.getByText('South Indian'));
    expect(onStyle).toHaveBeenCalledWith(VedicChartStyle.SOUTH);
    await fireEvent.press(screen.getByText('D9'));
    expect(screen.getByText(/Navamsa: the inner self/)).toBeTruthy();
  });

  test('without a birth hour the chart says it is counted from the Moon', async () => {
    const vedic = vedicOf(TestProfiles.other);
    expect(vedic.chart.lagna).toBeNull();
    await render(wrap(<VedicChartCard vedic={vedic} chartStyle={VedicChartStyle.SOUTH} onChartStyle={() => {}} />));
    expect(screen.getByText(/Chandra lagna/)).toBeTruthy();
  });

  test('nakshatra, marks, dashas and grahas name what the engine found', async () => {
    const vedic = vedicOf();
    await render(
      wrap(
        <>
          <VedicNakshatraCard vedic={vedic} />
          <VedicMarksCard vedic={vedic} />
          <VedicDashaCard vedic={vedic} />
          <VedicGrahasCard vedic={vedic} />
        </>,
      ),
    );
    expect(screen.getByText(/birth nakshatra/i)).toBeTruthy();
    expect(screen.getByText('Symbol')).toBeTruthy();
    expect(screen.getByText(/Atmakaraka/)).toBeTruthy();
    expect(vedic.karakas.get(Karaka.ATMA)).toBeDefined();
    expect(vedic.currentDasha).not.toBeNull();
    expect(screen.getByText(/^Now: /)).toBeTruthy();
    expect(screen.getAllByText('Ketu (south node)').length).toBeGreaterThan(0);
    expect(vedic.chart.grahas.get(Graha.SUN)!.house).not.toBeNull();
    await fireEvent.press(screen.getByText('Sub-periods'));
    expect(screen.getAllByText(/\d{4} – \d{4}/).length).toBeGreaterThan(9);
  });
});

describe('Vedic content keys', () => {
  test('every nakshatra has a symbol and a description, every yoga a meaning', () => {
    const keys = new Set<string>(STRING_KEYS);
    for (let i = 1; i <= 27; i++) {
      const n = String(i).padStart(2, '0');
      expect(keys.has(`vedic_nakshatra_symbol_${n}`)).toBe(true);
      expect(keys.has(`vedic_nakshatra_desc_${n}`)).toBe(true);
    }
    expect([...keys].filter((k) => k.startsWith('vedic_yoga_desc_'))).toHaveLength(19);
  });
});

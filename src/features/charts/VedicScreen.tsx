import { useState } from 'react';

import { useServices, useSettings } from '@/core/data';
import { DEFAULT_SETTINGS, type VedicChartStyle } from '@/core/model';
import { Reveal, useAdBack } from '@/core/ui';
import { OrtusLinkButton } from '@/designsystem';
import { useT } from '@/i18n';

import { ChartFootnote, ChartPage, type ReadyCharts } from './components/ChartFrame';
import {
  VedicChartCard,
  VedicDashaCard,
  VedicGlossarySheet,
  VedicGrahasCard,
  VedicMarksCard,
  VedicNakshatraCard,
} from './components/VedicCards';
import type { ChartsUiState } from './model/chartsModel';
import { useChartsModel } from './model/useChartsModel';

/** The Vedic chart route, wired to its own charts model and the chart-style setting. RN-only. */
export function VedicScreen() {
  const { state } = useChartsModel();
  const back = useAdBack();
  const { settings } = useServices();
  const chartStyle = useSettings()?.vedicChartStyle ?? DEFAULT_SETTINGS.vedicChartStyle;
  return (
    <VedicContent
      state={state}
      onBack={back}
      chartStyle={chartStyle}
      onChartStyle={(s) => void settings.setVedicChartStyle(s)}
    />
  );
}

export type VedicContentProps = {
  state: ChartsUiState;
  onBack: () => void;
  chartStyle: VedicChartStyle;
  onChartStyle: (style: VedicChartStyle) => void;
};

/** Vedic page: chart (D1/D9/D10), grahas, birth nakshatra, dashas, special marks, glossary. */
export function VedicContent({ state, onBack, chartStyle, onChartStyle }: VedicContentProps) {
  const { tf } = useT();
  return (
    <ChartPage title={tf('charts_vedic_title')} state={state} onBack={onBack}>
      {(ready) => <VedicBody ready={ready} chartStyle={chartStyle} onChartStyle={onChartStyle} />}
    </ChartPage>
  );
}

function VedicBody({
  ready,
  chartStyle,
  onChartStyle,
}: {
  ready: ReadyCharts;
  chartStyle: VedicChartStyle;
  onChartStyle: (style: VedicChartStyle) => void;
}) {
  const t = useT();
  const [glossary, setGlossary] = useState(false);
  const vedic = ready.charts.vedic;
  return (
    <>
      <Reveal index={0}>
        <VedicChartCard vedic={vedic} chartStyle={chartStyle} onChartStyle={onChartStyle} />
      </Reveal>
      <Reveal index={1}>
        <VedicMarksCard vedic={vedic} />
      </Reveal>
      <Reveal index={2}>
        <VedicNakshatraCard vedic={vedic} />
      </Reveal>
      <Reveal index={3}>
        <VedicDashaCard vedic={vedic} />
      </Reveal>
      <Reveal index={4}>
        <VedicGrahasCard vedic={vedic} />
      </Reveal>
      <Reveal index={5}>
        <OrtusLinkButton text={t.tf('vedic_glossary_open')} onPress={() => setGlossary(true)} />
      </Reveal>
      <Reveal index={6}>
        <ChartFootnote text={t.tf('vedic_footnote', vedic.chart.ayanamsa.toFixed(2))} />
      </Reveal>
      {glossary ? <VedicGlossarySheet onDismiss={() => setGlossary(false)} /> : null}
    </>
  );
}

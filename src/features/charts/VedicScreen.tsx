import { useMemo, useState } from 'react';

import { useServices, useSettings } from '@/core/data';
import { AdPlacement, DEFAULT_SETTINGS, type VedicChartStyle } from '@/core/model';
import { PlacementNativeAd, Reveal, useAdBack } from '@/core/ui';
import { OrtusLinkButton } from '@/designsystem';
import { AiConsentSheet } from '@/features/ai/AiSheets';
import { useReadingsOpener } from '@/features/ai/storedReadings';
import { useT } from '@/i18n';
import { navigateToVedicReading } from '@/navigation/routes';

import { ChartFootnote, ChartPage, type ReadyCharts } from './components/ChartFrame';
import {
  VedicChartCard,
  VedicDashaCard,
  VedicGlossarySheet,
  VedicGrahasCard,
  VedicMarksCard,
  VedicNakshatraCard,
} from './components/VedicCards';
import { VedicReadingsCard } from './components/VedicReadingsCard';
import type { ChartsUiState } from './model/chartsModel';
import { useChartsModel } from './model/useChartsModel';
import { vedicChartId } from './vedicChartFacts';
import { vedicReadingKeys } from './vedicReadings';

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
  const { vedicAi, vedicReadings, vedicRewardedAds, settings } = useServices();
  const aiConsent = useSettings()?.aiConsent ?? false;
  const chartId = vedicChartId(vedic);
  const keys = useMemo(() => vedicReadingKeys(chartId, t.language), [chartId, t.language]);
  const readings = useReadingsOpener({
    store: vedicReadings,
    keys,
    online: vedicAi !== null,
    consent: { granted: aiConsent, grant: () => settings.setAiConsent(true) },
    placement: AdPlacement.REWARD_VEDIC,
    showAd: () => vedicRewardedAds.show(),
    adFailedText: t.tf('vedic_reading_ad_failed'),
    navigate: navigateToVedicReading,
  });
  return (
    <>
      <Reveal index={0}>
        <VedicChartCard vedic={vedic} chartStyle={chartStyle} onChartStyle={onChartStyle} />
      </Reveal>
      <Reveal index={1}>
        <VedicReadingsCard
          access={readings.access}
          premium={readings.premium}
          notice={readings.notice}
          onOpen={readings.open}
        />
      </Reveal>
      <Reveal index={2}>
        <VedicMarksCard vedic={vedic} />
      </Reveal>
      <Reveal index={2}>
        <VedicNakshatraCard vedic={vedic} />
      </Reveal>
      <PlacementNativeAd placement={AdPlacement.NATIVE_MEDIA_CHARTS} />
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
      {readings.consentFor !== null ? (
        <AiConsentSheet onAccept={readings.acceptConsent} onDismiss={readings.dismissConsent} />
      ) : null}
    </>
  );
}

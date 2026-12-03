import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { useMembership, useServices, useSettings, type VedicReadingKind } from '@/core/data';
import { AdPlacement } from '@/core/model';
import { CollapsibleNativeAd, OrtusScreen, ReadingDisclaimer, useAdBack } from '@/core/ui';
import { OrtusTopBar } from '@/designsystem';
import { ReadingView } from '@/features/ai/storedReadings';
import { useT } from '@/i18n';

import { ChartsStateContent, type ReadyCharts } from './components/ChartFrame';
import { readingTitleKey } from './components/VedicReadingsCard';
import { useChartsModel } from './model/useChartsModel';
import { vedicChartFacts, vedicChartId } from './vedicChartFacts';
import { useVedicReading, VEDIC_READINGS } from './vedicReadings';

/** One AI reading of the Vedic chart, written once and kept on the device. RN-only. */
export function VedicReadingScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = (VEDIC_READINGS as readonly string[]).includes(params.kind ?? '')
    ? (params.kind as VedicReadingKind)
    : 'overview';
  const { state } = useChartsModel();
  const back = useAdBack();
  const t = useT();
  return (
    <OrtusScreen
      header={<OrtusTopBar title={t.tf(readingTitleKey(kind))} onBack={back} backAccessibilityLabel={t.tf('charts_back')} />}
      bottomOverlay={state.kind === 'ready' ? <CollapsibleNativeAd placement={AdPlacement.NATIVE_COLLAP_READING} /> : null}
    >
      <ChartsStateContent state={state}>
        {(ready) => (
          <>
            <ReadingBody ready={ready} kind={kind} />
            <ReadingDisclaimer />
          </>
        )}
      </ChartsStateContent>
    </OrtusScreen>
  );
}

function ReadingBody({ ready, kind }: { ready: ReadyCharts; kind: VedicReadingKind }) {
  const t = useT();
  const { vedicAi, vedicReadings } = useServices();
  const consent = useSettings()?.aiConsent ?? false;
  const premium = useMembership().kind === 'premium';
  const vedic = ready.charts.vedic;
  const facts = useMemo(() => vedicChartFacts(vedic, ready.charts.gender), [vedic, ready.charts.gender]);
  const chartId = useMemo(() => vedicChartId(vedic), [vedic]);
  const { state, retry } = useVedicReading(vedicAi, vedicReadings, kind, t.language, chartId, facts, { consent, premium });
  return <ReadingView state={state} onRetry={retry} />;
}

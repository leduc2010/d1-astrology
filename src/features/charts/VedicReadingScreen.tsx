import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useServices, type VedicReadingKind } from '@/core/data';
import { AdPlacement } from '@/core/model';
import { CollapsibleNativeAd, OrtusScreen, ReadingDisclaimer, useAdBack } from '@/core/ui';
import {
  OrtusButton,
  OrtusColors as c,
  OrtusCard,
  OrtusSpacing,
  OrtusSpinner,
  OrtusText,
  OrtusTopBar,
} from '@/designsystem';
import { useT } from '@/i18n';

import { ChartsStateContent, type ReadyCharts } from './components/ChartFrame';
import { readingTitleKey } from './components/VedicReadingsCard';
import { useChartsModel } from './model/useChartsModel';
import { vedicChartFacts, vedicChartId } from './vedicChartFacts';
import { readingBlocks, useVedicReading, VEDIC_READINGS, type ReadingState } from './vedicReadings';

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
  const vedic = ready.charts.vedic;
  const facts = useMemo(() => vedicChartFacts(vedic, ready.charts.gender), [vedic, ready.charts.gender]);
  const chartId = useMemo(() => vedicChartId(vedic), [vedic]);
  const { state, retry } = useVedicReading(vedicAi, vedicReadings, kind, t.language, chartId, facts);
  return <ReadingView state={state} onRetry={retry} />;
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

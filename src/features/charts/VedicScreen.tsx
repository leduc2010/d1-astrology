import { useMemo, useState } from 'react';

import { useMembership, useServices, useSettings, type VedicReadingKind } from '@/core/data';
import { AdPlacement, DEFAULT_SETTINGS, type VedicChartStyle } from '@/core/model';
import { PlacementNativeAd, Reveal, useAdBack, useAdPlacements, useResumedOnly } from '@/core/ui';
import { OrtusLinkButton } from '@/designsystem';
import { AiConsentSheet } from '@/features/ai/AiSheets';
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
import { PAID_READINGS, useReadingAccess, vedicUnlockKey } from './vedicReadings';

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
  const readings = useVedicReadingsOpener(vedicChartId(vedic), t.language, t.tf('vedic_reading_ad_failed'));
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

/**
 * Opening a reading: ask for the AI consent first (when the build has a proxy), then, for a paid
 * reading not yet unlocked, show a rewarded ad and keep the unlock for this chart. Premium, a
 * reading already kept, or rewarded ads being off (remote config, no consent) open it straight away.
 */
function useVedicReadingsOpener(chartId: string, language: string, adFailedText: string) {
  const { vedicAi, vedicReadings, vedicRewardedAds, settings } = useServices();
  const aiConsent = useSettings()?.aiConsent ?? false;
  const premium = useMembership().kind === 'premium';
  const rewardOn = useAdPlacements().has(AdPlacement.REWARD_VEDIC);
  const [version, setVersion] = useState(0);
  const access = useReadingAccess(vedicReadings, chartId, language, version);
  const [consentFor, setConsentFor] = useState<VedicReadingKind | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = useResumedOnly(navigateToVedicReading);

  const proceed = async (kind: VedicReadingKind) => {
    setNotice(null);
    const a = access.get(kind);
    if (PAID_READINGS.has(kind) && !premium && !a?.unlocked && !a?.saved) {
      if (rewardOn) {
        setBusy(true);
        const earned = await vedicRewardedAds.show().catch(() => false);
        setBusy(false);
        if (!earned) {
          setNotice(adFailedText);
          return;
        }
      }
      await vedicReadings.unlock(vedicUnlockKey(chartId, kind));
      setVersion((v) => v + 1);
    }
    go(kind);
  };

  const open = (kind: VedicReadingKind) => {
    if (busy) return;
    const saved = access.get(kind)?.saved ?? false;
    if (vedicAi !== null && !aiConsent && !saved) {
      setConsentFor(kind);
      return;
    }
    void proceed(kind);
  };

  return useMemo(
    () => ({
      access,
      premium,
      notice,
      consentFor,
      open,
      acceptConsent: () => {
        const kind = consentFor;
        setConsentFor(null);
        void settings.setAiConsent(true).then(() => (kind ? proceed(kind) : undefined));
      },
      dismissConsent: () => setConsentFor(null),
    }),
    // open/proceed close over the values listed; they are rebuilt with them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [access, premium, notice, consentFor, busy, aiConsent, rewardOn, vedicAi, chartId],
  );
}

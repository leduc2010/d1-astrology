import { useEffect, useMemo } from 'react';

import { useMembership, useServices, type MatchReadingKind } from '@/core/data';
import { AdPlacement } from '@/core/model';
import { CollapsibleNativeAd, OrtusScreen, ReadingDisclaimer, useAdBack } from '@/core/ui';
import { OrtusTopBar } from '@/designsystem';
import { ReadingView } from '@/features/ai/storedReadings';
import { useT } from '@/i18n';
import { goBack } from '@/navigation/routes';

import { MatchNotice } from './MatchCommon';
import { matchFacts } from './matchFacts';
import type { MatchReading } from './matchReading';
import { isMatchReadingKind, matchReadingTitleKey, useMatchAiConsent, useMatchReading } from './matchReadings';
import { useMatchResultModel } from './useMatchResultModel';

type Props = { partnerId: number; kind: string };

/** One AI reading of a pair, written once and kept on the device. RN-only (P13). */
export function MatchReadingScreen({ partnerId, kind: rawKind }: Props) {
  const kind = isMatchReadingKind(rawKind) ? rawKind : 'portrait';
  const { state } = useMatchResultModel(partnerId);
  const back = useAdBack();
  // A person deleted (or a link with no stored person behind it) closes the page.
  const isGone = state.kind === 'Gone';
  useEffect(() => {
    if (isGone) goBack();
  }, [isGone]);
  const t = useT();
  const title = state.kind === 'Ready' ? t.tf(matchReadingTitleKey(kind, state.partner.relationship)) : t.tf('match_title');
  return (
    <OrtusScreen
      header={<OrtusTopBar title={title} onBack={back} backAccessibilityLabel={t.tf('match_back')} />}
      bottomOverlay={state.kind === 'Ready' ? <CollapsibleNativeAd placement={AdPlacement.NATIVE_COLLAP_READING} /> : null}
    >
      {state.kind === 'NoProfile' ? <MatchNotice isMissingProfile /> : null}
      {state.kind === 'Unavailable' ? <MatchNotice isMissingProfile={false} /> : null}
      {state.kind === 'Ready' ? (
        <>
          <ReadingBody reading={state.reading} pairKey={state.pairKey} kind={kind} />
          <ReadingDisclaimer />
        </>
      ) : null}
    </OrtusScreen>
  );
}

type BodyProps = { reading: MatchReading; pairKey: string; kind: MatchReadingKind };

function ReadingBody({ reading, pairKey, kind }: BodyProps) {
  const t = useT();
  const { matchAi, matchReadings } = useServices();
  const consent = useMatchAiConsent();
  const premium = useMembership().kind === 'premium';
  const facts = useMemo(() => matchFacts(reading, t.language), [reading, t.language]);
  const { state, retry } = useMatchReading(matchAi, matchReadings, kind, t.language, reading.relationship, pairKey, facts, {
    consent,
    premium,
  });
  return <ReadingView state={state} onRetry={retry} />;
}

import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useServices, type MatchReadingKind } from '@/core/data';
import { AdPlacement } from '@/core/model';
import { CollapsibleNativeAd, OrtusScreen, PlacementNativeAd, Reveal, useResumedOnly } from '@/core/ui';
import {
  ButtonStyle,
  CalloutTone,
  Disclaimer,
  OrtusBottomSheet,
  OrtusCallout,
  OrtusColors,
  OrtusIcons,
  OrtusIconButton,
  OrtusTopBar,
  OrtusWideButton,
} from '@/designsystem';
import { useT } from '@/i18n';
import { AiConsentSheet } from '@/features/ai/AiSheets';
import { useReadingsOpener, type ReadingsOpener } from '@/features/ai/storedReadings';
import { goBack, navigateToMatchReading } from '@/navigation/routes';

import { MatchNotice } from './MatchCommon';
import { matchReadingKeys, useMatchAiConsent } from './matchReadings';
import { MatchReadingsCard } from './MatchReadingsCard';
import { MatchShareSheet } from './MatchShareSheet';
import { DimensionCards, MatchHero, StrengthsAndCares } from './MatchReadingParts';
import { SystemCards, TimingCard } from './MatchSystemCards';
import type { MatchResultUiState } from './matchResultModel';
import { useMatchResultModel } from './useMatchResultModel';

/** A pair's match, wired to its model; a person who is no longer stored closes the page. */
export function MatchResultScreen({ partnerId }: { partnerId: number }) {
  const model = useMatchResultModel(partnerId);
  const onBack = useResumedOnly(goBack);
  // A person deleted elsewhere (Me > Profiles) while this page sits behind it closes the page only
  // once it is in front again; going back now would pop the screen the user is looking at.
  const isFocused = useIsFocused();
  const onGone = isFocused ? goBack : WAIT_UNTIL_IN_FRONT;
  return <MatchResultContent state={model.state} onDelete={model.onDelete} onGone={onGone} onBack={onBack} />;
}

const WAIT_UNTIL_IN_FRONT = (): void => undefined;

export type MatchResultContentProps = {
  state: MatchResultUiState;
  onDelete: () => void;
  onGone: () => void;
  onBack: () => void;
};

/** S07-03 (P13): two charts read through five systems, gathered into five dimensions — never one score. */
export function MatchResultContent({ state, onDelete, onGone, onBack }: MatchResultContentProps) {
  const { tf } = useT();
  // Delete sits in the header, where the collapsed ad at the bottom can never cover it.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isGone = state.kind === 'Gone';
  useEffect(() => {
    if (isGone) onGone();
  }, [isGone, onGone]);
  const title =
    state.kind === 'Ready' ? tf('match_pair_name', state.reading.first.name, state.reading.second.name) : tf('match_title');
  return (
    <OrtusScreen
      header={
        <OrtusTopBar
          title={title}
          onBack={onBack}
          backAccessibilityLabel={tf('match_back')}
          actions={
            state.kind === 'Ready' ? (
              <OrtusIconButton
                icon={OrtusIcons.Trash}
                accessibilityLabel={tf('match_delete')}
                onPress={() => setConfirmDelete(true)}
                tint={OrtusColors.textSecondary}
              />
            ) : null
          }
        />
      }
      bottomOverlay={state.kind === 'Ready' ? <CollapsibleNativeAd placement={AdPlacement.NATIVE_COLLAP_MATCH} /> : null}
    >
      {state.kind === 'NoProfile' ? <MatchNotice isMissingProfile /> : null}
      {state.kind === 'Unavailable' ? <MatchNotice isMissingProfile={false} /> : null}
      {state.kind === 'Ready' ? <ReadyContent state={state} /> : null}
      {state.kind === 'Ready' && confirmDelete ? (
        <DeleteSheet name={state.partner.profile.name} onConfirm={onDelete} onDismiss={() => setConfirmDelete(false)} />
      ) : null}
    </OrtusScreen>
  );
}

type Ready = Extract<MatchResultUiState, { kind: 'Ready' }>;

function ReadyContent({ state }: { state: Ready }) {
  const { tf } = useT();
  const reading = state.reading;
  const readings = useMatchReadingsOpener(state.partner.id, state.pairKey);
  const [sharing, setSharing] = useState(false);
  return (
    <>
      <Reveal index={0}>
        <MatchHero reading={reading} />
      </Reveal>
      <Reveal index={1}>
        <StrengthsAndCares reading={reading} />
      </Reveal>
      <Reveal index={2}>
        <MatchReadingsCard opener={readings} relationship={reading.relationship} />
      </Reveal>
      <Reveal index={2}>
        <DimensionCards reading={reading} />
      </Reveal>
      <PlacementNativeAd placement={AdPlacement.NATIVE_MEDIA_MATCH} />
      <Reveal index={3}>
        <SystemCards reading={reading} />
      </Reveal>
      <Reveal index={4}>
        <TimingCard reading={reading} />
      </Reveal>
      <OrtusWideButton
        text={tf('match_share')}
        onPress={() => setSharing(true)}
        variant={ButtonStyle.Outline}
        leadingIcon={OrtusIcons.Share}
      />
      <Disclaimer text={tf('match_disclaimer')} />
      {state.deleteFailed ? <OrtusCallout text={tf('match_delete_failed')} tone={CalloutTone.Warning} /> : null}
      {readings.consentFor !== null ? (
        <AiConsentSheet
          onAccept={readings.acceptConsent}
          onDismiss={readings.dismissConsent}
          title={tf('match_ai_consent_title')}
          body={tf('match_ai_consent_body')}
          accept={tf('match_ai_consent_accept')}
        />
      ) : null}
      {sharing ? <MatchShareSheet reading={reading} onDismiss={() => setSharing(false)} /> : null}
    </>
  );
}

/** The pair's AI readings: consent first, a rewarded ad for the paid ones, kept per pair. */
function useMatchReadingsOpener(partnerId: number, pairKey: string): ReadingsOpener<MatchReadingKind> {
  const t = useT();
  const { matchAi, matchReadings, matchRewardedAds, settings } = useServices();
  const granted = useMatchAiConsent();
  const keys = useMemo(() => matchReadingKeys(pairKey, t.language), [pairKey, t.language]);
  const navigate = useCallback((kind: MatchReadingKind) => navigateToMatchReading(partnerId, kind), [partnerId]);
  return useReadingsOpener({
    store: matchReadings,
    keys,
    online: matchAi !== null,
    consent: {
      granted,
      grant: async () => {
        await settings.setAiConsent(true);
        await settings.setMatchAiConsent(true);
      },
    },
    placement: AdPlacement.REWARD_MATCH,
    showAd: () => matchRewardedAds.show(),
    adFailedText: t.tf('vedic_reading_ad_failed'),
    navigate,
  });
}

type DeleteSheetProps = { name: string; onConfirm: () => void; onDismiss: () => void };

export function DeleteSheet({ name, onConfirm, onDismiss }: DeleteSheetProps) {
  const { tf } = useT();
  return (
    <OrtusBottomSheet onDismiss={onDismiss} title={tf('match_delete_title', name)} subtitle={tf('match_delete_body')}>
      {(close) => (
        <>
          <OrtusWideButton
            text={tf('match_delete_confirm')}
            onPress={() => {
              close();
              onConfirm();
            }}
          />
          <OrtusWideButton text={tf('match_delete_cancel')} onPress={close} variant={ButtonStyle.Outline} />
        </>
      )}
    </OrtusBottomSheet>
  );
}


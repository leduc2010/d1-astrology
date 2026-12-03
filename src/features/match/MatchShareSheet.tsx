import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { NameSeal } from '@/core/ui';
import {
  ButtonStyle,
  OrtusBottomSheet,
  OrtusColors,
  OrtusGradients,
  OrtusRadii,
  OrtusSizes,
  OrtusSpacing,
  OrtusStroke,
  OrtusTag,
  OrtusText,
  OrtusWideButton,
} from '@/designsystem';
import { useT } from '@/i18n';

import { MatchRadar } from './MatchRadar';
import type { MatchReading } from './matchReading';
import { coupleLabel, coupleTag, dimensionLevelName, dimensionName, levelTone } from './matchText';

type Props = { reading: MatchReading; onDismiss: () => void };

/** The host view captured as the picture. */
type CardElement = ComponentRef<typeof View>;

/**
 * A picture of the match to send to friends (P13.5): both names, the couple label, the web and the
 * five levels. Never a birth date, time or place. Previewed in a sheet, then shared as a PNG.
 */
export function MatchShareSheet({ reading, onDismiss }: Props) {
  const t = useT();
  const card = useRef<CardElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      // Loaded on use: a build without the native module fails here, not when the match pages load.
      const Sharing = await import('expo-sharing');
      if (!(await Sharing.isAvailableAsync())) throw new Error('sharing unavailable');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t.tf('match_share_title') });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <OrtusBottomSheet onDismiss={onDismiss} title={t.tf('match_share_title')}>
      {(close) => (
        <>
          <ShareCard reading={reading} cardRef={card} />
          {failed ? (
            <OrtusText variant="caption" color={OrtusColors.danger}>
              {t.tf('match_share_failed')}
            </OrtusText>
          ) : null}
          <OrtusWideButton text={t.tf('match_share_send')} onPress={() => void share()} enabled={!busy} />
          <OrtusWideButton text={t.tf('premium_close')} onPress={close} variant={ButtonStyle.Outline} />
        </>
      )}
    </OrtusBottomSheet>
  );
}

function ShareCard({ reading, cardRef }: { reading: MatchReading; cardRef: RefObject<CardElement | null> }) {
  const t = useT();
  return (
    <View ref={cardRef} collapsable={false} style={styles.card}>
      <OrtusText variant="label" color={OrtusColors.accent} style={styles.center}>
        {t.tf('app_name').toUpperCase()}
      </OrtusText>
      <View style={styles.pair}>
        <View style={styles.person}>
          <NameSeal
            name={reading.first.name}
            branch={reading.first.lunarYear.branch}
            size={OrtusSizes.matchShareSeal}
            variant="sealInitialMedium"
          />
          <OrtusText variant="title" color={OrtusColors.textPrimary} numberOfLines={1}>
            {reading.first.name}
          </OrtusText>
        </View>
        <View style={styles.person}>
          <NameSeal
            name={reading.second.name}
            branch={reading.second.lunarYear.branch}
            size={OrtusSizes.matchShareSeal}
            variant="sealInitialMedium"
          />
          <OrtusText variant="title" color={OrtusColors.textPrimary} numberOfLines={1}>
            {reading.second.name}
          </OrtusText>
        </View>
      </View>
      <OrtusText variant="headerTitle" color={OrtusColors.accentLight} style={styles.center}>
        {coupleLabel(t, reading.couple)}
      </OrtusText>
      <OrtusText variant="caption" color={OrtusColors.textBody} style={styles.center}>
        {coupleTag(t, reading.couple)}
      </OrtusText>
      <MatchRadar dimensions={reading.dimensions.dimensions} romantic={reading.romantic} size={OrtusSizes.matchRadarSmall} />
      <View style={styles.levels}>
        {reading.dimensions.dimensions.map((d) => (
          <View key={d.dimension} style={styles.level}>
            <OrtusText variant="caption" color={OrtusColors.textBody} style={styles.fill}>
              {dimensionName(t, d.dimension, reading.romantic)}
            </OrtusText>
            <OrtusTag text={dimensionLevelName(t, d.level)} tone={levelTone(d.level)} />
          </View>
        ))}
      </View>
      <OrtusText variant="footnote" color={OrtusColors.textMuted} style={styles.center}>
        {t.tf('match_share_footer')}
      </OrtusText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Opaque: the picture keeps the night sky outside the app too.
  card: {
    gap: OrtusSpacing.sm,
    padding: OrtusSpacing.md,
    borderRadius: OrtusRadii.card,
    borderWidth: OrtusStroke.hairline,
    borderColor: OrtusColors.cardBorder,
    backgroundColor: OrtusColors.surfaceSolid,
    backgroundImage: OrtusGradients.night,
  },
  center: { textAlign: 'center' },
  pair: { flexDirection: 'row', justifyContent: 'space-around' },
  person: { alignItems: 'center', gap: OrtusSpacing.xs, flex: 1 },
  levels: { gap: OrtusSpacing.xxs },
  level: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.sm },
  fill: { flex: 1 },
});

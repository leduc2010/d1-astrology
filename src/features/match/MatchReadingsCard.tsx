import { StyleSheet, View } from 'react-native';

import type { MatchReadingKind } from '@/core/data';
import type { Relationship } from '@/core/model';
import {
  OrtusColors as c,
  OrtusCard,
  OrtusIcons,
  OrtusListRow,
  OrtusSpacing,
  OrtusText,
  RowTrailing,
  SectionLabel,
} from '@/designsystem';
import type { ReadingsOpener } from '@/features/ai/storedReadings';
import { useT } from '@/i18n';

import { MATCH_READINGS, matchReadingSubtitleKey, matchReadingTitleKey, PAID_MATCH_READINGS } from './matchReadings';

type Props = { opener: ReadingsOpener<MatchReadingKind>; relationship: Relationship };

/** The four AI readings of a pair: the free portrait and three a rewarded ad unlocks for this pair. */
export function MatchReadingsCard({ opener, relationship }: Props) {
  const t = useT();
  return (
    <View style={styles.block}>
      <SectionLabel text={t.tf('match_readings_title')} />
      <OrtusCard contentPadding={OrtusSpacing.none}>
        {MATCH_READINGS.map((kind, i) => {
          const a = opener.access.get(kind);
          const paid = PAID_MATCH_READINGS.has(kind);
          const tag = a?.saved
            ? t.tf('vedic_reading_saved')
            : !paid
              ? t.tf('vedic_reading_free')
              : opener.premium || a?.unlocked
                ? t.tf('vedic_reading_unlocked')
                : t.tf('vedic_reading_locked');
          const locked = paid && !opener.premium && !a?.unlocked && !a?.saved;
          return (
            <OrtusListRow
              key={kind}
              title={t.tf(matchReadingTitleKey(kind, relationship))}
              subtitle={t.tf('match_detail', tag, t.tf(matchReadingSubtitleKey(kind, relationship)))}
              icon={locked ? OrtusIcons.Lock : OrtusIcons.Sparkle}
              trailing={RowTrailing.Chevron}
              showDivider={i < MATCH_READINGS.length - 1}
              onPress={() => opener.open(kind)}
            />
          );
        })}
      </OrtusCard>
      <OrtusText variant="caption" color={c.textSecondary}>
        {t.tf('match_readings_hint')}
      </OrtusText>
      {opener.notice ? (
        <OrtusText variant="caption" color={c.danger}>
          {opener.notice}
        </OrtusText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: OrtusSpacing.cardGap },
});

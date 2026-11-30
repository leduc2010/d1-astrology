import { StyleSheet, View } from 'react-native';

import type { VedicReadingKind } from '@/core/data';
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
import type { StringKey } from '@/i18n';
import { useT } from '@/i18n';

import { PAID_READINGS, VEDIC_READINGS, type ReadingAccess } from '../vedicReadings';

const TITLE: Record<VedicReadingKind, StringKey> = {
  overview: 'vedic_reading_overview_title',
  nakshatra: 'vedic_reading_nakshatra_title',
  love: 'vedic_reading_love_title',
  career: 'vedic_reading_career_title',
  karma: 'vedic_reading_karma_title',
};
const SUBTITLE: Record<VedicReadingKind, StringKey> = {
  overview: 'vedic_reading_overview_subtitle',
  nakshatra: 'vedic_reading_nakshatra_subtitle',
  love: 'vedic_reading_love_subtitle',
  career: 'vedic_reading_career_subtitle',
  karma: 'vedic_reading_karma_subtitle',
};

export const readingTitleKey = (kind: VedicReadingKind): StringKey => TITLE[kind];

export type VedicReadingsCardProps = {
  access: ReadonlyMap<VedicReadingKind, ReadingAccess>;
  /** Premium opens every reading without an ad. */
  premium: boolean;
  /** Shown under the list after an ad that did not finish. */
  notice: string | null;
  onOpen: (kind: VedicReadingKind) => void;
};

/** The five AI readings: free ones, and the paid ones a rewarded ad unlocks for this chart. */
export function VedicReadingsCard({ access, premium, notice, onOpen }: VedicReadingsCardProps) {
  const t = useT();
  return (
    <View style={styles.block}>
      <SectionLabel text={t.tf('vedic_readings_title')} />
      <OrtusCard contentPadding={OrtusSpacing.none}>
        {VEDIC_READINGS.map((kind, i) => {
          const a = access.get(kind);
          const tag = a?.saved
            ? t.tf('vedic_reading_saved')
            : !PAID_READINGS.has(kind)
              ? t.tf('vedic_reading_free')
              : premium || a?.unlocked
                ? t.tf('vedic_reading_unlocked')
                : t.tf('vedic_reading_locked');
          const locked = PAID_READINGS.has(kind) && !premium && !a?.unlocked && !a?.saved;
          return (
            <OrtusListRow
              key={kind}
              title={t.tf(TITLE[kind])}
              subtitle={`${t.tf(SUBTITLE[kind])} · ${tag}`}
              icon={locked ? OrtusIcons.Lock : OrtusIcons.Sparkle}
              trailing={RowTrailing.Chevron}
              showDivider={i < VEDIC_READINGS.length - 1}
              onPress={() => onOpen(kind)}
            />
          );
        })}
      </OrtusCard>
      <OrtusText variant="caption" color={c.textSecondary}>
        {t.tf('vedic_readings_hint')}
      </OrtusText>
      {notice ? (
        <OrtusText variant="caption" color={c.danger}>
          {notice}
        </OrtusText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: OrtusSpacing.cardGap },
});

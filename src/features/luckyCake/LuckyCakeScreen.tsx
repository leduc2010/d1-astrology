import { useMemo } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { capitalized, fullDateText, OrtusScreen } from '@/core/ui';
import {
  ButtonStyle,
  Disclaimer,
  OrtusCard,
  OrtusColors as c,
  OrtusRadii,
  OrtusSpacing,
  OrtusStroke,
  OrtusText,
  OrtusTopBar,
  OrtusWideButton,
  SectionLabel,
} from '@/designsystem';
import { type CivilDate, parseIsoDate } from '@/engine';
import { useT } from '@/i18n';
import { goBack, navigateToDay } from '@/navigation/routes';

import { LUCKY_CAKE_PICTURE } from './luckyCakePicture';
import { luckyCakeEpochDay, luckyCakeLineKey, luckyCakeTipKey } from './luckyCakePlan';

/** The picture is twice as wide as it is tall. */
const PICTURE_ASPECT = 2;

const today = (): CivilDate => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
};

/** The day of a `/lucky-cake/[date]` route parameter; an unreadable one shows today. */
export function luckyCakeDayOfParam(param: unknown): CivilDate {
  return (typeof param === 'string' ? parseIsoDate(param) : null) ?? today();
}

/**
 * One morning's lucky cake, opened from its notification or the "See the tip" button: the picture,
 * that day's line and the small step that goes with it. RN-only.
 */
export function LuckyCakeScreen({ day }: { day: CivilDate }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const epochDay = luckyCakeEpochDay(day);
  const dateText = useMemo(() => capitalized(fullDateText(day, t.language), t.language), [day, t.language]);
  const pictureWidth = Math.max(0, width - 2 * OrtusSpacing.screen);
  return (
    <OrtusScreen
      style={{ paddingBottom: insets.bottom }}
      header={
        <OrtusTopBar title={t.tf('lucky_cake_title')} onBack={goBack} backAccessibilityLabel={t.tf('lucky_cake_back')} />
      }
    >
      <Image
        source={LUCKY_CAKE_PICTURE}
        style={[styles.picture, { width: pictureWidth, height: pictureWidth / PICTURE_ASPECT }]}
        resizeMode="cover"
        accessible
        accessibilityRole="image"
        accessibilityLabel={t.tf('lucky_cake_picture_description')}
      />
      <View style={styles.intro}>
        <OrtusText variant="captionStrong" color={c.accent}>
          {dateText}
        </OrtusText>
        <OrtusText variant="display" color={c.textPrimary} accessibilityRole="header" testID="lucky-cake-line">
          {t.tf(luckyCakeLineKey(epochDay))}
        </OrtusText>
      </View>
      <OrtusCard>
        <View style={styles.tip}>
          <SectionLabel text={t.tf('lucky_cake_tip_heading')} />
          <OrtusText variant="body" color={c.textBody} testID="lucky-cake-tip">
            {t.tf(luckyCakeTipKey(epochDay))}
          </OrtusText>
        </View>
      </OrtusCard>
      <OrtusWideButton
        text={t.tf('lucky_cake_see_day')}
        onPress={() => navigateToDay(day)}
        variant={ButtonStyle.Outline}
      />
      <Disclaimer text={t.tf('lucky_cake_note')} />
    </OrtusScreen>
  );
}

const styles = StyleSheet.create({
  picture: {
    alignSelf: 'center',
    borderRadius: OrtusRadii.card,
    borderWidth: OrtusStroke.hairline,
    borderColor: c.cardBorder,
  },
  intro: { gap: OrtusSpacing.xs, paddingTop: OrtusSpacing.xs },
  tip: { gap: OrtusSpacing.xs },
});

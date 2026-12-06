import { StyleSheet, View } from 'react-native';

import { OrtusColors, OrtusSpacing, OrtusSpinner, OrtusText } from '@/designsystem';
import { useT } from '@/i18n';

/** Shown in a birth place picker while the online city search is on its way. */
export function PlaceSearching() {
  const t = useT();
  const text = t.tf('place_searching');
  return (
    <View style={styles.row} accessible accessibilityLabel={text} accessibilityLiveRegion="polite">
      <OrtusSpinner />
      <OrtusText variant="body" color={OrtusColors.textSecondary}>
        {text}
      </OrtusText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: OrtusSpacing.xs, paddingVertical: OrtusSpacing.xs },
});

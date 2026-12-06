import { Modal, StyleSheet, View } from 'react-native';

import {
  OrtusColors as c,
  OrtusIcons,
  OrtusLinkButton,
  OrtusRadii,
  OrtusSizes,
  OrtusSpacing,
  OrtusStroke,
  OrtusText,
  OrtusWideButton,
  useReducedMotion,
} from '@/designsystem';
import { useT } from '@/i18n';

export type NoNetworkDialogProps = {
  visible: boolean;
  onOpenSettings: () => void;
  onRetry: () => void;
};

/** Back and taps outside do nothing: the dialog only goes once the connection is back. */
const stayOpen = (): void => undefined;

/**
 * The blocking "no internet" card (Leansoft `NoInternetDialogFragment`): not cancelable, one button
 * to the system's Wi-Fi / mobile data settings, and a quiet "Try again".
 */
export function NoNetworkDialog({ visible, onOpenSettings, onRetry }: NoNetworkDialogProps) {
  const { tf } = useT();
  const reduced = useReducedMotion();
  return (
    <Modal
      transparent
      visible={visible}
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={stayOpen}
    >
      <View style={styles.scrim}>
        <View style={styles.card} accessibilityViewIsModal accessibilityLiveRegion="polite">
          <View style={styles.iconCircle}>
            <OrtusIcons.Globe size={OrtusSizes.icon} color={c.accent} />
          </View>
          <OrtusText variant="h2" color={c.textPrimary} style={styles.center} accessibilityRole="header">
            {tf('network_offline_title')}
          </OrtusText>
          <OrtusText variant="body" color={c.textSecondary} style={styles.center}>
            {tf('network_offline_body')}
          </OrtusText>
          <OrtusWideButton
            text={tf('network_offline_settings')}
            leadingIcon={OrtusIcons.Settings}
            onPress={onOpenSettings}
            style={styles.button}
          />
          <OrtusLinkButton text={tf('network_offline_retry')} onPress={onRetry} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: OrtusSpacing.xxl,
    backgroundColor: c.scrim,
  },
  card: {
    alignItems: 'center',
    gap: OrtusSpacing.sm,
    padding: OrtusSpacing.xl,
    borderRadius: OrtusRadii.panel,
    borderWidth: OrtusStroke.hairline,
    borderColor: c.sheetBorder,
    backgroundColor: c.surfaceSolid,
  },
  iconCircle: {
    width: OrtusSizes.infoTile,
    height: OrtusSizes.infoTile,
    borderRadius: OrtusRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: OrtusStroke.hairline,
    borderColor: c.cardBorder,
  },
  center: { textAlign: 'center' },
  button: { marginTop: OrtusSpacing.xs },
});

import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { initialOf, OrtusShapes, OrtusSizes, OrtusStroke, OrtusText, type OrtusTypeVariant } from '../../designsystem';
import { type Branch, branchElement } from '../../engine';
import { elementColors } from './elementStyle';

/* Shared bits for showing people: the owner and the others they added. (relationshipName is in textItems.) */

export type NameSealProps = {
  /** The person's name; the seal shows its first letter. */
  name: string;
  /** The person's lunar year branch; its element tints the seal. */
  branch: Branch;
  size?: number;
  variant?: OrtusTypeVariant;
  style?: StyleProp<ViewStyle>;
};

/**
 * A person as a round seal: the initial of their name, tinted by their year's element. The year
 * itself is named in the text beside the seal, in the reader's language.
 */
export function NameSeal({ name, branch, size = OrtusSizes.matchSeal, variant = 'sealInitial', style }: NameSealProps) {
  const tone = elementColors(branchElement(branch));
  return (
    <View
      style={[
        styles.seal,
        { width: size, height: size, backgroundColor: tone.container, borderColor: tone.content },
        style,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <OrtusText variant={variant} color={tone.content}>
        {initialOf(name)}
      </OrtusText>
    </View>
  );
}

const styles = StyleSheet.create({
  seal: {
    ...OrtusShapes.pill,
    overflow: 'hidden',
    borderWidth: OrtusStroke.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

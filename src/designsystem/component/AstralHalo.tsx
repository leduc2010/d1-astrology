import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type EasingFunction,
  type EasingFunctionFactory,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useReducedMotion } from '../theme/DesignSystemProvider';
import { OrtusColors as c } from '../theme/colors';
import { OrtusSizes } from '../theme/dimens';
import { OrtusMotion } from '../theme/motion';
import { withAlpha } from '../theme/palette';

/** One concentric ring: diameter and stroke as fractions of the halo, plus its alpha. */
type Ring = { readonly diameter: number; readonly stroke: number; readonly alpha: number; readonly light?: boolean };

// Geometry from Figma S01-01/S01-08, as fractions of the halo size.
const RINGS: readonly Ring[] = [
  { diameter: 0.762, stroke: 0.0034, alpha: 0.3 },
  { diameter: 0.708, stroke: 0.0167, alpha: 0.28 },
  { diameter: 0.712, stroke: 0.0333, alpha: 0.75 },
  { diameter: 0.654, stroke: 0.0034, alpha: 0.35 },
  { diameter: 0.519, stroke: 0.0034, alpha: 0.18, light: true },
  { diameter: 0.362, stroke: 0.0034, alpha: 0.4 },
];
const MAIN_RING = RINGS[2];
const CORE_RADIUS = 0.13;
const NEBULA_PEAK = 0.6;
const GLINT_ORBIT = 0.44;
const GLINT_RADIUS = 0.009;
const GLINT_ANGLES = [18, 96, 161, 232, 301] as const;
const GLINT_ALPHAS = [1, 0.8, 0.9, 0.7, 1] as const;

/** Breathing amplitude of the nebula and core. */
const BREATH = 0.06;
const ORBIT_PERIOD = OrtusMotion.AMBIENT * 4;
const SWEEP_PERIOD = OrtusMotion.CEREMONIAL * 2;
const SWEEP_ANGLE = 70;
const FULL_TURN = 360;
const DEG = Math.PI / 180;

/** An endless loop from 0 to [to]; stays at 0 when [running] is false. */
function useLoop(running: boolean, to: number, duration: number, easing: EasingFunction | EasingFunctionFactory, reverse: boolean) {
  const value = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(value);
    value.set(0);
    if (!running) return;
    value.set(withRepeat(withTiming(to, { duration, easing }), -1, reverse));
    return () => cancelAnimation(value);
  }, [running, to, duration, easing, reverse, value]);
  return value;
}

export type AstralHaloProps = {
  /** Square size in dp; defaults to `OrtusSizes.halo`. */
  size?: number;
  /** Adds a bright arc sweeping the main ring (work in progress). */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
};

const NEBULA_GRADIENT = `radial-gradient(circle closest-side, ${withAlpha(c.nebula, NEBULA_PEAK)} 0%, ${withAlpha(c.nebula, 0)} 100%)`;
const CORE_GRADIENT = `radial-gradient(circle closest-side, ${withAlpha(c.accentLight, 1)} 0%, ${withAlpha(c.accentLight, 0)} 100%)`;

/**
 * The astral mark: nebula glow, concentric gold rings and a soft star core, with glints drifting
 * slowly around it. Purely decorative (hidden from screen readers); motion stops under reduced motion.
 *
 * The shapes are drawn once; only views around them breathe, turn and fade, so the GPU composites
 * each frame (react-native-svg would re-rasterise its whole canvas on the CPU for every change).
 */
export function AstralHalo({ size = OrtusSizes.halo, active = false, style }: AstralHaloProps) {
  const reduced = useReducedMotion();
  const breath = useLoop(!reduced, 1, OrtusMotion.AMBIENT / 2, OrtusMotion.glide, true);
  const orbit = useLoop(!reduced, FULL_TURN, ORBIT_PERIOD, Easing.linear, false);
  const sweep = useLoop(!reduced && active, FULL_TURN, SWEEP_PERIOD, OrtusMotion.glide, false);

  const d = size;
  // The nebula breathes past the square, as Compose draws without clipping.
  const breathing = useAnimatedStyle(() => ({ transform: [{ scale: 1 + BREATH * breath.get() }] }));
  const orbiting = useAnimatedStyle(() => ({ transform: [{ rotate: `${orbit.get()}deg` }] }));
  const sweeping = useAnimatedStyle(() => ({ transform: [{ rotate: `${sweep.get()}deg` }] }));
  const center = d / 2;
  const core = d * CORE_RADIUS;

  return (
    <View
      style={[{ width: d, height: d }, style]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.layer, { width: d, height: d, backgroundImage: NEBULA_GRADIENT }, breathing]} />
      <Svg width={d} height={d} style={styles.layer}>
        {RINGS.map((ring, i) => (
          <Circle
            key={i}
            cx={center}
            cy={center}
            r={(d * ring.diameter) / 2}
            fill="none"
            stroke={ring.light ? c.accentLight : c.accent}
            strokeOpacity={ring.alpha}
            strokeWidth={d * ring.stroke}
          />
        ))}
      </Svg>
      {active ? (
        <Animated.View style={[styles.layer, { width: d, height: d }, sweeping]}>
          <Sweep d={d} />
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          styles.layer,
          { left: center - core, top: center - core, width: 2 * core, height: 2 * core, backgroundImage: CORE_GRADIENT },
          breathing,
        ]}
      />
      <Animated.View style={[styles.layer, { width: d, height: d }, orbiting]}>
        <Svg width={d} height={d}>
          {GLINT_ANGLES.map((base, i) => {
            const rad = base * DEG;
            return (
              <Circle
                key={i}
                cx={center + d * GLINT_ORBIT * Math.cos(rad)}
                cy={center + d * GLINT_ORBIT * Math.sin(rad)}
                r={d * GLINT_RADIUS * (1 + (i % 2))}
                fill={c.starGlint}
                fillOpacity={GLINT_ALPHAS[i]}
              />
            );
          })}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** The bright arc from 0° to SWEEP_ANGLE on the main ring; the view around it turns. */
function Sweep({ d }: { d: number }) {
  const center = d / 2;
  const radius = (d * MAIN_RING.diameter) / 2;
  const to = SWEEP_ANGLE * DEG;
  const path = `M${center + radius} ${center}A${radius} ${radius} 0 0 1 ${center + radius * Math.cos(to)} ${center + radius * Math.sin(to)}`;
  return (
    <Svg width={d} height={d}>
      <Path d={path} fill="none" stroke={c.accentLight} strokeWidth={d * MAIN_RING.stroke} strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
});

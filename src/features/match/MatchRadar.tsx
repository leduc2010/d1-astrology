import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import { OrtusAlpha, OrtusColors, OrtusSizes, OrtusStroke, OrtusText, withAlpha } from '@/designsystem';
import type { DimensionReading } from '@/engine';
import { useT } from '@/i18n';

import { dimensionLevelName, dimensionName } from './matchText';

/** Grid rings, as fractions of the radius. */
const RINGS = [0.25, 0.5, 0.75, 1];
/** Radius of the web as a share of the box; the rest holds the labels. */
const WEB = 0.27;
/** Labels sit this far out from the web's edge, as a share of the box. */
const LABEL_GAP = 0.09;
/** A very low score still shows as a small point, not a collapse into the centre. */
const MIN_REACH = 0.08;
/** Scores run −2…+2. */
const SCORE_SPAN = 4;
/** A pentagon is shorter than it is wide: the box is cut to it, the centre sits a little high. */
const HEIGHT = 0.86;
const CENTRE_Y = 0.45;

/** Where a fraction of the radius falls on axis [i] of five, the first pointing up. */
function point(i: number, reach: number, centre: readonly [number, number], radius: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return [centre[0] + Math.cos(angle) * radius * reach, centre[1] + Math.sin(angle) * radius * reach];
}

const reachOf = (score: number): number => Math.min(1, Math.max(MIN_REACH, (score + SCORE_SPAN / 2) / SCORE_SPAN));

type Props = {
  dimensions: readonly DimensionReading[];
  romantic: boolean;
  /** Width of the box; the labels keep their size. */
  size?: number;
};

/** The five dimensions as a web: a shape to read, with no number on it. */
export function MatchRadar({ dimensions, romantic, size = OrtusSizes.matchRadar }: Props) {
  const t = useT();
  const height = size * HEIGHT;
  const centre = [size / 2, size * CENTRE_Y] as const;
  const radius = size * WEB;
  const ring = (f: number) =>
    dimensions.map((_, i) => point(i, f, centre, radius).join(',')).join(' ');
  const shape = dimensions.map((d, i) => point(i, reachOf(d.score), centre, radius));
  const summary = dimensions
    .map((d) => `${dimensionName(t, d.dimension, romantic)}: ${dimensionLevelName(t, d.level)}`)
    .join(', ');
  const labelWidth = OrtusSizes.matchRadarLabel;
  return (
    <View
      style={[styles.box, { width: size, height }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.tf('match_radar_label', summary)}
    >
      <Svg width={size} height={height}>
        {RINGS.map((f) => (
          <Polygon key={f} points={ring(f)} fill="none" stroke={OrtusColors.chart.gridLine} strokeWidth={OrtusStroke.hairline} />
        ))}
        {dimensions.map((d, i) => {
          const [x, y] = point(i, 1, centre, radius);
          return <Line key={d.dimension} x1={centre[0]} y1={centre[1]} x2={x} y2={y} stroke={OrtusColors.chart.gridLine} strokeWidth={OrtusStroke.hairline} />;
        })}
        <Polygon
          points={shape.map((p) => p.join(',')).join(' ')}
          fill={withAlpha(OrtusColors.mystic, OrtusAlpha.RADAR_FILL)}
          stroke={OrtusColors.accent}
          strokeWidth={OrtusStroke.control}
        />
        {shape.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={OrtusSizes.dotSmall} fill={OrtusColors.accentLight} />
        ))}
      </Svg>
      {dimensions.map((d, i) => {
        const [x, y] = point(i, 1 + LABEL_GAP / WEB, centre, radius);
        return (
          <View
            key={d.dimension}
            style={[styles.label, { width: labelWidth, left: x - labelWidth / 2, top: y - OrtusSizes.tagHeight / 2 }]}
            importantForAccessibility="no-hide-descendants"
          >
            <OrtusText variant="micro" color={OrtusColors.textSecondary} style={styles.center} numberOfLines={2}>
              {dimensionName(t, d.dimension, romantic)}
            </OrtusText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'center' },
  label: { position: 'absolute', alignItems: 'center' },
  center: { textAlign: 'center' },
});

import Svg, { Circle, Line, Rect } from 'react-native-svg';

import { OrtusColors as c, OrtusSizes, OrtusSpacing, OrtusStroke, withAlpha } from '@/designsystem';

/**
 * A Tử Vi palace board on a 60-unit square: twelve palaces round the edge of a 4 × 4 grid, the
 * centre left open as on the chart, one palace lit and the Zi Wei star in the middle.
 */
const UNITS = 60;
const CELL = UNITS / 4;
const FRAME_ALPHA = 0.5;
const PALACE_ALPHA = 0.18;

/** Drawn inside the hub's art box, inset like the natal and Vedic tiles. */
const ART_SIZE = OrtusSizes.chartArt - 2 * OrtusSpacing.xs;

/** Small emblem of a Tử Vi chart for the Charts hub card. RN-only. */
export function ZiWeiArt() {
  const u = ART_SIZE / UNITS;
  const hair = OrtusStroke.hairline / u;
  const line = { stroke: withAlpha(c.accent, FRAME_ALPHA), strokeWidth: hair };
  return (
    <Svg
      width={ART_SIZE}
      height={ART_SIZE}
      viewBox={`0 0 ${UNITS} ${UNITS}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect x={CELL} y={0} width={CELL} height={CELL} fill={withAlpha(c.accent, PALACE_ALPHA)} />
      <Rect x={hair / 2} y={hair / 2} width={UNITS - hair} height={UNITS - hair} fill="none" {...line} />
      {/* Full lines between the outer ring and the open centre. */}
      <Line x1={CELL} y1={0} x2={CELL} y2={UNITS} {...line} />
      <Line x1={3 * CELL} y1={0} x2={3 * CELL} y2={UNITS} {...line} />
      <Line x1={0} y1={CELL} x2={UNITS} y2={CELL} {...line} />
      <Line x1={0} y1={3 * CELL} x2={UNITS} y2={3 * CELL} {...line} />
      {/* The middle palace borders on each side, stopping at the centre. */}
      <Line x1={2 * CELL} y1={0} x2={2 * CELL} y2={CELL} {...line} />
      <Line x1={2 * CELL} y1={3 * CELL} x2={2 * CELL} y2={UNITS} {...line} />
      <Line x1={0} y1={2 * CELL} x2={CELL} y2={2 * CELL} {...line} />
      <Line x1={3 * CELL} y1={2 * CELL} x2={UNITS} y2={2 * CELL} {...line} />
      <Circle cx={UNITS / 2} cy={UNITS / 2} r={4} fill={c.accentLight} />
    </Svg>
  );
}

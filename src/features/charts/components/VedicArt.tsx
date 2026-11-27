import Svg, { Circle, Line, Polygon, Rect } from 'react-native-svg';

import { OrtusColors as c, OrtusSizes, OrtusSpacing, OrtusStroke, withAlpha } from '@/designsystem';

/** A North Indian chart frame on a 60-unit square, with the first house lit and a small Moon. */
const UNITS = 60;
const FRAME_ALPHA = 0.5;
const HOUSE_ALPHA = 0.18;

/** Drawn inside the hub's art box, inset like the natal tile. */
const ART_SIZE = OrtusSizes.chartArt - 2 * OrtusSpacing.xs;

/** Small emblem of a Vedic chart for the Charts hub card. RN-only. */
export function VedicArt() {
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
      <Polygon points="30,0 45,15 30,30 15,15" fill={withAlpha(c.accent, HOUSE_ALPHA)} />
      <Rect x={hair / 2} y={hair / 2} width={UNITS - hair} height={UNITS - hair} fill="none" {...line} />
      <Line x1={0} y1={0} x2={60} y2={60} {...line} />
      <Line x1={60} y1={0} x2={0} y2={60} {...line} />
      <Polygon points="30,0 60,30 30,60 0,30" fill="none" {...line} />
      <Circle cx={30} cy={15} r={3} fill={c.accentLight} />
      <Circle cx={15} cy={30} r={2} fill={c.textPrimary} />
    </Svg>
  );
}

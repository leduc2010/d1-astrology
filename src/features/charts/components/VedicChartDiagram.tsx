import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { G, Line, Polygon, Rect, Text as SvgText, TSpan } from 'react-native-svg';

import { zodiacGlyph } from '@/core/ui';
import { OrtusColors as c, OrtusStroke, OrtusTypography } from '@/designsystem';
import { GRAHAS, type Graha } from '@/engine';
import { VedicChartStyle } from '@/core/model';

import {
  labelOffsets,
  NORTH_HOUSES,
  NORTH_LINES,
  SOUTH_GRID,
  southCellOfSign,
  type Pt,
} from '../model/vedicChartLayout';

/** One mark to draw inside a sign: a graha abbreviation, optionally flagged retrograde. */
export interface ChartMark {
  readonly key: string;
  readonly text: string;
  readonly retrograde?: boolean;
  readonly accent?: boolean;
}

export type VedicChartDiagramProps = {
  style: VedicChartStyle;
  /** Sign counted as the first house (the lagna, or the Moon's sign without a birth time). */
  firstSign: number;
  /** Sign 0..11 of each graha in the varga drawn. */
  signs: ReadonlyMap<Graha, number>;
  shortName: (g: Graha) => string;
  retrograde: (g: Graha) => boolean;
  /** Mark for the first house ("Asc"); null without a birth time. */
  lagnaLabel: string | null;
  /** Written in the middle of the South Indian grid. */
  centreLabel: string;
  description: string;
};

/** Sizes relative to the chart side. */
const MARK_SIZE = 0.042;
const SIGN_SIZE = 0.034;
const LINE_HEIGHT = 0.052;
const COLUMN_WIDTH = 0.1;
const SOUTH_COLUMN_WIDTH = 0.11;

/**
 * A Vedic chart drawn as a static SVG, North Indian (diamond) or South Indian (grid). Static by
 * design: a light drawing that never moves, so reduced motion needs nothing special.
 */
export function VedicChartDiagram(props: VedicChartDiagramProps) {
  const [size, setSize] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setSize(e.nativeEvent.layout.width);
  return (
    <View
      style={styles.frame}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={props.description}
    >
      {size > 0 ? (
        <Svg width={size} height={size}>
          {props.style === VedicChartStyle.NORTH ? <North {...props} size={size} /> : <South {...props} size={size} />}
        </Svg>
      ) : null}
    </View>
  );
}

/** Marks per sign, the lagna first. */
function marksBySign(props: VedicChartDiagramProps): Map<number, ChartMark[]> {
  const out = new Map<number, ChartMark[]>();
  const push = (sign: number, m: ChartMark) => out.set(sign, [...(out.get(sign) ?? []), m]);
  if (props.lagnaLabel !== null) push(props.firstSign, { key: 'asc', text: props.lagnaLabel, accent: true });
  for (const g of GRAHAS) {
    const sign = props.signs.get(g);
    if (sign !== undefined) push(sign, { key: `g${g}`, text: props.shortName(g), retrograde: props.retrograde(g) });
  }
  return out;
}

const font = OrtusTypography.footnote.fontFamily;

function Marks({ marks, at, size, offsets }: { marks: readonly ChartMark[]; at: Pt; size: number; offsets: readonly Pt[] }) {
  return (
    <>
      {marks.map((m, i) => {
        const [dx, dy] = offsets[i] ?? [0, 0];
        return (
          <SvgText
            key={m.key}
            x={(at[0] + dx) * size}
            y={(at[1] + dy) * size + MARK_SIZE * size * 0.36}
            fontSize={MARK_SIZE * size}
            fontFamily={font}
            fill={m.accent ? c.accent : c.textPrimary}
            textAnchor="middle"
          >
            {m.text}
            {m.retrograde ? (
              <TSpan fontSize={MARK_SIZE * size * 0.7} fill={c.accentLight}>
                R
              </TSpan>
            ) : null}
          </SvgText>
        );
      })}
    </>
  );
}

function North(props: VedicChartDiagramProps & { size: number }) {
  const { size, firstSign } = props;
  const marks = marksBySign(props);
  const px = ([x, y]: Pt) => `${x * size},${y * size}`;
  return (
    <G>
      {NORTH_HOUSES.map((h) => (
        <Polygon key={`p${h.house}`} points={h.polygon.map(px).join(' ')} fill={h.house === 1 ? c.accentGlowSoft : 'none'} />
      ))}
      {NORTH_LINES.map(([a, b], i) => (
        <Line
          key={`l${i}`}
          x1={a[0] * size}
          y1={a[1] * size}
          x2={b[0] * size}
          y2={b[1] * size}
          stroke={c.chart.gridLine}
          strokeWidth={OrtusStroke.hairline}
        />
      ))}
      {NORTH_HOUSES.map((h) => {
        const sign = (firstSign + h.house - 1) % 12;
        const list = marks.get(sign) ?? [];
        return (
          <G key={`h${h.house}`}>
            <SvgText
              x={h.signAnchor[0] * size}
              y={h.signAnchor[1] * size + SIGN_SIZE * size * 0.36}
              fontSize={SIGN_SIZE * size}
              fontFamily={font}
              fill={c.textMuted}
              textAnchor="middle"
            >
              {sign + 1}
            </SvgText>
            <Marks
              marks={list}
              at={h.labelAnchor}
              size={size}
              offsets={labelOffsets(list.length, h.flow, h.perRow, COLUMN_WIDTH, LINE_HEIGHT)}
            />
          </G>
        );
      })}
    </G>
  );
}

function South(props: VedicChartDiagramProps & { size: number }) {
  const { size, firstSign, centreLabel } = props;
  const marks = marksBySign(props);
  const cell = size / SOUTH_GRID;
  return (
    <G>
      {Array.from({ length: 12 }, (_, sign) => {
        const [row, col] = southCellOfSign(sign);
        const x = col * cell;
        const y = row * cell;
        const list = marks.get(sign) ?? [];
        const isFirst = sign === firstSign;
        const centre: Pt = [(x + cell / 2) / size, (y + cell * 0.58) / size];
        return (
          <G key={`s${sign}`}>
            <Rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={isFirst ? c.accentGlowSoft : 'none'}
              stroke={c.chart.gridLine}
              strokeWidth={OrtusStroke.hairline}
            />
            {isFirst ? (
              <Line x1={x} y1={y + cell * 0.32} x2={x + cell * 0.32} y2={y} stroke={c.accent} strokeWidth={OrtusStroke.hairline} />
            ) : null}
            <SvgText
              x={x + cell - cell * 0.1}
              y={y + cell * 0.2}
              fontSize={SIGN_SIZE * size}
              fill={c.textMuted}
              textAnchor="end"
            >
              {zodiacGlyph(sign)}
            </SvgText>
            <Marks
              marks={list}
              at={centre}
              size={size}
              offsets={labelOffsets(list.length, 'rows', 2, SOUTH_COLUMN_WIDTH, LINE_HEIGHT)}
            />
          </G>
        );
      })}
      <SvgText
        x={size / 2}
        y={size / 2 + MARK_SIZE * size * 0.36}
        fontSize={MARK_SIZE * size}
        fontFamily={font}
        fill={c.textSecondary}
        textAnchor="middle"
      >
        {centreLabel}
      </SvgText>
    </G>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 1 },
});

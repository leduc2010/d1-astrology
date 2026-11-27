/**
 * Geometry of the two Indian chart drawings, in a unit square (0..1, y down). RN-only.
 *
 * North Indian: houses are fixed and signs move. House 1 is the top diamond, then counter-clockwise:
 * 2–3 upper left, 4 left diamond, 5–6 lower left, 7 bottom diamond, 8–9 lower right, 10 right
 * diamond, 11–12 upper right. Each house shows its sign number (1 = Aries).
 *
 * South Indian: signs are fixed in the outer ring of a 4×4 grid, Pisces top-left, running clockwise;
 * the lagna sign is marked.
 */

export type Pt = readonly [number, number];

/** How labels stack inside a cell: in rows (wide cells) or a column (narrow side triangles). */
export type Flow = 'rows' | 'column';

export interface NorthHouse {
  /** 1..12 */
  readonly house: number;
  readonly polygon: readonly Pt[];
  /** Where the sign number sits (near the centre-facing corner). */
  readonly signAnchor: Pt;
  /** Centre of the label block. */
  readonly labelAnchor: Pt;
  readonly flow: Flow;
  /** Labels per row before wrapping (rows flow only). */
  readonly perRow: number;
}

const TL: Pt = [0, 0];
const TR: Pt = [1, 0];
const BR: Pt = [1, 1];
const BL: Pt = [0, 1];
const T: Pt = [0.5, 0];
const R: Pt = [1, 0.5];
const B: Pt = [0.5, 1];
const L: Pt = [0, 0.5];
const C: Pt = [0.5, 0.5];
const Q1: Pt = [0.25, 0.25];
const Q2: Pt = [0.75, 0.25];
const Q3: Pt = [0.75, 0.75];
const Q4: Pt = [0.25, 0.75];

const house = (
  n: number,
  polygon: readonly Pt[],
  signAnchor: Pt,
  labelAnchor: Pt,
  flow: Flow,
  perRow: number,
): NorthHouse => Object.freeze({ house: n, polygon, signAnchor, labelAnchor, flow, perRow });

export const NORTH_HOUSES: readonly NorthHouse[] = [
  house(1, [T, Q2, C, Q1], [0.5, 0.43], [0.5, 0.21], 'rows', 3),
  house(2, [TL, T, Q1], [0.25, 0.19], [0.25, 0.075], 'rows', 3),
  house(3, [TL, Q1, L], [0.19, 0.25], [0.075, 0.25], 'column', 1),
  house(4, [L, Q1, C, Q4], [0.43, 0.5], [0.21, 0.5], 'rows', 3),
  house(5, [L, Q4, BL], [0.19, 0.75], [0.075, 0.75], 'column', 1),
  house(6, [BL, Q4, B], [0.25, 0.81], [0.25, 0.925], 'rows', 3),
  house(7, [B, Q4, C, Q3], [0.5, 0.57], [0.5, 0.79], 'rows', 3),
  house(8, [B, Q3, BR], [0.75, 0.81], [0.75, 0.925], 'rows', 3),
  house(9, [BR, Q3, R], [0.81, 0.75], [0.925, 0.75], 'column', 1),
  house(10, [R, Q3, C, Q2], [0.57, 0.5], [0.79, 0.5], 'rows', 3),
  house(11, [R, Q2, TR], [0.81, 0.25], [0.925, 0.25], 'column', 1),
  house(12, [TR, Q2, T], [0.75, 0.19], [0.75, 0.075], 'rows', 3),
];

/** The lines that draw the North Indian frame: outer square, both diagonals, inner diamond. */
export const NORTH_LINES: readonly (readonly [Pt, Pt])[] = [
  [TL, TR],
  [TR, BR],
  [BR, BL],
  [BL, TL],
  [TL, BR],
  [TR, BL],
  [T, R],
  [R, B],
  [B, L],
  [L, T],
];

/** House (1..12) whose sign is [sign] when the first house holds [firstSign]. */
export const northHouseOfSign = (sign: number, firstSign: number): number => ((((sign - firstSign) % 12) + 12) % 12) + 1;

/** South Indian grid cell [row, column] of each sign (0 = Aries). */
const SOUTH_CELL: readonly (readonly [number, number])[] = [
  [0, 1], // Aries
  [0, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
  [3, 2],
  [3, 1],
  [3, 0],
  [2, 0],
  [1, 0],
  [0, 0], // Pisces
];

export const SOUTH_GRID = 4;

export const southCellOfSign = (sign: number): readonly [number, number] => SOUTH_CELL[((sign % 12) + 12) % 12]!;

/**
 * Offsets (unit square) of [count] labels around [anchor], [lineHeight] apart. Rows flow fills
 * up to [perRow] per row, [columnWidth] apart, rows centred on the anchor.
 */
export function labelOffsets(
  count: number,
  flow: Flow,
  perRow: number,
  columnWidth: number,
  lineHeight: number,
): readonly Pt[] {
  if (count === 0) return [];
  const per = flow === 'column' ? 1 : Math.max(1, perRow);
  const rows = Math.ceil(count / per);
  const out: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / per);
    const inRow = Math.min(per, count - row * per);
    const col = i % per;
    out.push([(col - (inRow - 1) / 2) * columnWidth, (row - (rows - 1) / 2) * lineHeight]);
  }
  return out;
}

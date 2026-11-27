import { labelOffsets, NORTH_HOUSES, northHouseOfSign, SOUTH_GRID, southCellOfSign } from '../model/vedicChartLayout';

describe('Vedic chart layout', () => {
  test('North Indian: twelve houses, the 1st on top, each inside the unit square', () => {
    expect(NORTH_HOUSES.map((h) => h.house)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(NORTH_HOUSES[0]!.labelAnchor[1]).toBeLessThan(0.5);
    expect(NORTH_HOUSES[6]!.labelAnchor[1]).toBeGreaterThan(0.5);
    for (const h of NORTH_HOUSES) {
      for (const [x, y] of [...h.polygon, h.signAnchor, h.labelAnchor]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(1);
      }
    }
    // Houses run counter-clockwise: the 4th on the left, the 10th on the right.
    expect(NORTH_HOUSES[3]!.labelAnchor[0]).toBeLessThan(0.5);
    expect(NORTH_HOUSES[9]!.labelAnchor[0]).toBeGreaterThan(0.5);
  });

  test('house of a sign counts from the first sign', () => {
    expect(northHouseOfSign(3, 3)).toBe(1);
    expect(northHouseOfSign(2, 3)).toBe(12);
    expect(northHouseOfSign(9, 3)).toBe(7);
  });

  test('South Indian: signs fill the outer ring once, Pisces top-left and Aries beside it', () => {
    const cells = Array.from({ length: 12 }, (_, s) => southCellOfSign(s).join(','));
    expect(new Set(cells).size).toBe(12);
    expect(southCellOfSign(11)).toEqual([0, 0]);
    expect(southCellOfSign(0)).toEqual([0, 1]);
    expect(southCellOfSign(6)).toEqual([3, 2]);
    for (const c of cells) {
      const [row, col] = c.split(',').map(Number) as [number, number];
      const onRing = row === 0 || col === 0 || row === SOUTH_GRID - 1 || col === SOUTH_GRID - 1;
      expect(onRing).toBe(true);
    }
  });

  test('labels are centred on the anchor and wrap after the row width', () => {
    expect(labelOffsets(0, 'rows', 3, 0.1, 0.05)).toEqual([]);
    const one = labelOffsets(1, 'rows', 3, 0.1, 0.05);
    expect(one[0]![0]).toBeCloseTo(0);
    expect(one[0]![1]).toBeCloseTo(0);
    const four = labelOffsets(4, 'rows', 3, 0.1, 0.05);
    expect(four.map(([, y]) => y)).toEqual([-0.025, -0.025, -0.025, 0.025]);
    expect(four[3]![0]).toBeCloseTo(0);
    const column = labelOffsets(3, 'column', 3, 0.1, 0.05);
    expect(column.map(([x]) => x)).toEqual([0, 0, 0]);
    expect(column[0]![1]).toBeCloseTo(-0.05);
  });
});

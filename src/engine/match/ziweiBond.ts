import { Element, type StemBranch, napAm } from '../ganzhi/ganzhi';
import { branchOfRole, Bureau, mainStarsIn, PalaceRole, type MainStar, type ZiWeiChart } from '../ziwei/ziwei';
import { elementBondOf, type ElementBond } from './folk';

/**
 * Tử Vi "hợp bàn": two charts laid side by side. RN-only.
 *
 * - "Truyền tinh": a main star in one person's Spouse palace that sits in the other's Life palace
 *   (the partner one chart describes is the person the other chart is).
 * - The Life element (nạp âm of the year pillar) and the bureau (Cục) of the two charts.
 */
export interface ZiWeiBond {
  /** Main stars in the first's Spouse palace also in the second's Life palace. */
  readonly firstSpouseInSecondLife: readonly MainStar[];
  /** Main stars in the second's Spouse palace also in the first's Life palace. */
  readonly secondSpouseInFirstLife: readonly MainStar[];
  /** Main stars shared by the two Life palaces. */
  readonly sharedLifeStars: readonly MainStar[];
  readonly lifeElements: ElementBond;
  readonly bureaus: ElementBond;
}

const BUREAU_ELEMENT: Readonly<Record<Bureau, Element>> = {
  [Bureau.WATER_2]: Element.WATER,
  [Bureau.WOOD_3]: Element.WOOD,
  [Bureau.METAL_4]: Element.METAL,
  [Bureau.EARTH_5]: Element.EARTH,
  [Bureau.FIRE_6]: Element.FIRE,
};

const starsIn = (chart: ZiWeiChart, role: PalaceRole): MainStar[] => mainStarsIn(chart, branchOfRole(chart, role));
const shared = (x: readonly MainStar[], y: readonly MainStar[]): MainStar[] => x.filter((s) => y.includes(s));

/** [aYear]/[bYear] are the lunar year pillars the charts were counted in (their nạp âm is the Life element). */
export function ziWeiBond(a: ZiWeiChart, aYear: StemBranch, b: ZiWeiChart, bYear: StemBranch): ZiWeiBond {
  const aLife = starsIn(a, PalaceRole.LIFE);
  const bLife = starsIn(b, PalaceRole.LIFE);
  return Object.freeze({
    firstSpouseInSecondLife: Object.freeze(shared(starsIn(a, PalaceRole.SPOUSE), bLife)),
    secondSpouseInFirstLife: Object.freeze(shared(starsIn(b, PalaceRole.SPOUSE), aLife)),
    sharedLifeStars: Object.freeze(shared(aLife, bLife)),
    lifeElements: elementBondOf(napAm(aYear), napAm(bYear)),
    bureaus: elementBondOf(BUREAU_ELEMENT[a.bureau], BUREAU_ELEMENT[b.bureau]),
  });
}

import { pillarsStrength, type ResolvedBirth } from '@/core/data';
import { Gender, Relationship } from '@/core/model';
import {
  ashtakoot,
  baziBond,
  branchBondOf,
  compositeCore,
  coupleElements,
  crossAspects,
  dashaAt,
  detectYogas,
  elementBalance,
  Graha,
  houseMansionOf,
  houseOverlays,
  julianDate,
  lifeTrigram,
  luckCovers,
  luckPillars,
  luckRunsForward,
  ManglikMatch,
  manglikMatch,
  matchDimensions,
  naYinBondOf,
  stemBondOf,
  stemElement,
  toLunar,
  Yoga,
  ziWeiBond,
  isClearWeddingYear,
  weddingYears,
  yearPillar,
  type AshtakootResult,
  type BaziBond,
  type BaziMatchSide,
  type BranchBond,
  type CivilDate,
  type CompositeCore,
  type CrossAspect,
  type Element,
  type HouseMansion,
  type HouseOverlay,
  type MatchDimensions,
  type MatchInputs,
  type NaYinBond,
  type StemBond,
  type StemBranch,
  type Trigram,
  type WeddingYear,
  type ZiWeiBond,
  vimshottari,
} from '@/engine';
import { fullYears } from '@/features/charts/model/birthCharts';

/**
 * One pair read through five systems (P13, RN-only): the five dimensions plus what each system
 * saw, for the result page. Worked out once per pair; pure apart from [today].
 */

/** Cross aspects listed on the Western card. */
export const WESTERN_ASPECTS_SHOWN = 8;

/** Years the wedding-year check looks ahead. */
export const WEDDING_YEARS_AHEAD = 3;

export interface PairSide {
  readonly name: string;
  readonly male: boolean;
  readonly hasTime: boolean;
  /** Folk "tuổi" (year by Tết). */
  readonly lunarYear: StemBranch;
  readonly lifeTrigram: Trigram;
  readonly dayPillar: StemBranch;
  readonly dayElement: Element;
  readonly usefulElement: Element;
  /** The ten-year luck pillar running today, if any. */
  readonly luck: StemBranch | null;
  /** The Vimshottari mahadasha lord running today, if any. */
  readonly dasha: Graha | null;
  readonly manglik: boolean;
  /** Sidereal Moon longitude (its nakshatra drives the Ashtakoot). */
  readonly moonSidereal: number;
}

export interface FolkPair {
  readonly yearStems: StemBond;
  readonly yearBranches: BranchBond;
  readonly naYin: NaYinBond;
  readonly mansion: HouseMansion;
}

export interface MatchReading {
  readonly first: PairSide;
  readonly second: PairSide;
  readonly relationship: Relationship;
  /** Partners and spouses: spouse stars and Manglik count. */
  readonly romantic: boolean;
  readonly dimensions: MatchDimensions;
  /** The two day-master elements, in a stable order (the couple label). */
  readonly couple: readonly [Element, Element];
  readonly western: {
    readonly aspects: readonly CrossAspect[];
    readonly overlaysFirstInSecond: readonly HouseOverlay[];
    readonly overlaysSecondInFirst: readonly HouseOverlay[];
    readonly composite: CompositeCore;
  };
  readonly bazi: BaziBond;
  /** Null unless both birth times are known. */
  readonly ziwei: ZiWeiBond | null;
  readonly vedic: {
    readonly ashtakoot: AshtakootResult;
    readonly manglik: ManglikMatch;
    /** The first person was read as the groom (the man, or the first of two of one gender). */
    readonly firstIsGroom: boolean;
  };
  readonly folk: FolkPair;
  /** Only for partners not yet married. */
  readonly wedding: readonly WeddingYear[] | null;
}

export const isRomantic = (r: Relationship): boolean => r === Relationship.PARTNER || r === Relationship.SPOUSE;

function currentLuck(birth: ResolvedBirth, today: CivilDate): StemBranch | null {
  const pillars = birth.pillars();
  const forward = luckRunsForward(pillars.year.stem, birth.profile.gender === Gender.MALE);
  const luck = luckPillars(pillars.month, forward, Math.round(birth.luckStartYears()));
  const age = fullYears(birth.solarDate, today);
  return luck.find((lp) => luckCovers(lp, age))?.pillar ?? null;
}

function pairSide(birth: ResolvedBirth, today: CivilDate): PairSide {
  const pillars = birth.pillars();
  const male = birth.profile.gender === Gender.MALE;
  const vedic = birth.vedic();
  const moon = vedic.grahas.get(Graha.MOON)!.longitude;
  const dashas = vimshottari(moon, vedic.jd);
  return Object.freeze({
    name: birth.profile.name,
    male,
    hasTime: birth.profile.clock !== null,
    lunarYear: birth.lunarYearPillar,
    // Cung phi follows the lunar year, as in Vietnamese practice.
    lifeTrigram: lifeTrigram(birth.lunarDate.year, male),
    dayPillar: pillars.day,
    dayElement: stemElement(pillars.day.stem),
    usefulElement: pillarsStrength(pillars).useful,
    luck: currentLuck(birth, today),
    dasha: dashaAt(dashas, julianDate(today, 12))?.mahadasha.lord ?? null,
    manglik: detectYogas(vedic).some((y) => y.yoga === Yoga.MANGLIK),
    moonSidereal: moon,
  });
}

function baziSide(birth: ResolvedBirth, side: PairSide): BaziMatchSide {
  const p = birth.pillars();
  const known = [p.year, p.month, p.day, p.hour].filter((x): x is StemBranch => x !== null);
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    hour: p.hour,
    male: side.male,
    useful: side.usefulElement,
    balance: elementBalance(known),
    luck: side.luck,
  };
}

/** Reads [a] (the owner) and [b] against each other. Throws when either chart cannot be worked out. */
export function matchReadingOf(a: ResolvedBirth, b: ResolvedBirth, relationship: Relationship, today: CivilDate): MatchReading {
  const first = pairSide(a, today);
  const second = pairSide(b, today);
  const romantic = isRomantic(relationship);
  const aspects = crossAspects(a.natal(), b.natal());
  const overlaysFirstInSecond = houseOverlays(a.natal(), b.natal());
  const overlaysSecondInFirst = houseOverlays(b.natal(), a.natal());
  const bazi = baziBond(baziSide(a, first), baziSide(b, second));
  const za = a.ziWei();
  const zb = b.ziWei();
  const ziwei = za && zb ? ziWeiBond(za, yearPillar(a.chartLunarDate.year), zb, yearPillar(b.chartLunarDate.year)) : null;
  const firstIsGroom = first.male || !second.male;
  const groom = firstIsGroom ? first : second;
  const bride = firstIsGroom ? second : first;
  const koota = ashtakoot(groom.moonSidereal, bride.moonSidereal);
  const manglik = manglikMatch(first.manglik, second.manglik);
  const folk: FolkPair = Object.freeze({
    yearStems: stemBondOf(first.lunarYear.stem, second.lunarYear.stem),
    yearBranches: branchBondOf(first.lunarYear.branch, second.lunarYear.branch),
    naYin: naYinBondOf(first.lunarYear, second.lunarYear),
    mansion: houseMansionOf(first.lifeTrigram, second.lifeTrigram),
  });
  const wedding =
    relationship === Relationship.PARTNER
      ? weddingYears(
          { lunarBirthYear: a.lunarDate.year, male: first.male },
          { lunarBirthYear: b.lunarDate.year, male: second.male },
          // Wedding years are lunar: before Tết the running lunar year is still last year's.
          toLunar(today).year,
          WEDDING_YEARS_AHEAD,
        )
      : null;
  const inputs: MatchInputs = {
    aspects,
    overlaysFirstInSecond,
    overlaysSecondInFirst,
    bazi,
    ziwei,
    ashtakoot: koota,
    manglik,
    folk,
    weddingYears: wedding ? { clear: wedding.filter(isClearWeddingYear).length, of: wedding.length } : null,
    romantic,
  };
  return Object.freeze({
    first,
    second,
    relationship,
    romantic,
    dimensions: matchDimensions(inputs),
    couple: coupleElements(first.dayElement, second.dayElement),
    western: Object.freeze({
      aspects: Object.freeze(aspects.slice(0, WESTERN_ASPECTS_SHOWN)),
      overlaysFirstInSecond,
      overlaysSecondInFirst,
      composite: compositeCore(a.natal(), b.natal()),
    }),
    bazi,
    ziwei,
    vedic: Object.freeze({ ashtakoot: koota, manglik, firstIsGroom }),
    folk,
    wedding,
  });
}

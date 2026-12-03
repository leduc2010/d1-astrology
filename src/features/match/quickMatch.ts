import {
  branchBondOf,
  folkMatchSignals,
  houseMansionOf,
  isClearWeddingYear,
  lifeTrigram,
  naYinBondOf,
  stemBondOf,
  weddingYears,
  yearPillar,
  type Signal,
  type StemBranch,
  type WeddingYear,
} from '@/engine';

import type { FolkPair } from './matchReading';
import { WEDDING_YEARS_AHEAD } from './matchReading';

/**
 * The quick age match (P13.5): only two lunar birth years (by Tết) and genders, read the folk way.
 * A free door into the full five-system match, which needs the whole birth data.
 */

export interface QuickPerson {
  /** Lunar birth year, counted from Tết. */
  readonly year: number;
  readonly male: boolean;
}

export interface QuickMatch {
  readonly first: StemBranch;
  readonly second: StemBranch;
  readonly folk: FolkPair;
  /** Folk signals, for the support/care dots. */
  readonly signals: readonly Signal[];
  /** Wedding years ahead; null unless one is a man and the other a woman. */
  readonly wedding: readonly WeddingYear[] | null;
}

/** Earliest birth year offered (the app's birth range starts in 1901). */
export const QUICK_FIRST_YEAR = 1901;

export function quickMatchOf(a: QuickPerson, b: QuickPerson, thisYear: number): QuickMatch {
  const first = yearPillar(a.year);
  const second = yearPillar(b.year);
  const folk: FolkPair = Object.freeze({
    yearStems: stemBondOf(first.stem, second.stem),
    yearBranches: branchBondOf(first.branch, second.branch),
    naYin: naYinBondOf(first, second),
    mansion: houseMansionOf(lifeTrigram(a.year, a.male), lifeTrigram(b.year, b.male)),
  });
  const wedding =
    a.male !== b.male
      ? weddingYears({ lunarBirthYear: a.year, male: a.male }, { lunarBirthYear: b.year, male: b.male }, thisYear, WEDDING_YEARS_AHEAD)
      : null;
  const signals = folkMatchSignals(
    folk,
    wedding ? { clear: wedding.filter(isClearWeddingYear).length, of: wedding.length } : null,
  );
  return Object.freeze({ first, second, folk, signals: Object.freeze(signals), wedding });
}

/** The years a wheel offers, newest last. */
export const quickYears = (thisYear: number): readonly number[] =>
  Array.from({ length: thisYear - QUICK_FIRST_YEAR + 1 }, (_, i) => QUICK_FIRST_YEAR + i);

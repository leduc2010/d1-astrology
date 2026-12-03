import { branchOf, type Branch } from '../ganzhi/ganzhi';
import { mod } from '../util';
import { trineGroup } from './folk';

/**
 * Folk checks of a wedding year, by lunar years. RN-only.
 *
 * - Kim Lâu: the bride's nominal age (tuổi mụ) leaves 1, 3, 6 or 8 when divided by 9.
 * - Tam Tai: three years in a row for each Tam hợp group of birth branches (Thân Tý Thìn: Dần, Mão,
 *   Thìn; Dần Ngọ Tuất: Thân, Dậu, Tuất; Tỵ Dậu Sửu: Hợi, Tý, Sửu; Hợi Mão Mùi: Tỵ, Ngọ, Mùi).
 * - Hoang Ốc: the nominal age counted round six stations (Nhất Cát, Nhì Nghi, Tam Địa Sát, Tứ Tấn
 *   Tài, Ngũ Thọ Tử, Lục Hoang Ốc); the 3rd, 5th and 6th are unfavourable. Mostly read for the groom.
 */

/** Nominal age (tuổi mụ) in lunar year [year] for someone born in lunar year [birthYear]. */
export const nominalAge = (birthYear: number, year: number): number => year - birthYear + 1;

export const isKimLau = (nominalAgeValue: number): boolean => [1, 3, 6, 8].includes(mod(nominalAgeValue, 9));

/** Year branch of lunar year [year] (Tý for 2020). */
export const yearBranch = (year: number): Branch => branchOf(mod(year - 4, 12));

/** The three Tam Tai branches for someone born in a year of [birthBranch]. */
export function tamTaiBranches(birthBranch: Branch): readonly Branch[] {
  // The group's growth branch (Thân for Thân Tý Thìn) is followed, two branches on, by the Tam Tai run.
  const lead = trineGroup(birthBranch)[0]!;
  return [branchOf(lead + 6), branchOf(lead + 7), branchOf(lead + 8)];
}

export const isTamTai = (birthYear: number, year: number): boolean =>
  tamTaiBranches(yearBranch(birthYear)).includes(yearBranch(year));

export enum HoangOcStation {
  NHAT_CAT,
  NHI_NGHI,
  TAM_DIA_SAT,
  TU_TAN_TAI,
  NGU_THO_TU,
  LUC_HOANG_OC,
}

/** Tens start at stations 1..6 (10 at Nhất Cát, 20 at Nhì Nghi…), then the units count on. */
export function hoangOcStation(nominalAgeValue: number): HoangOcStation {
  const tens = Math.floor(nominalAgeValue / 10);
  const units = nominalAgeValue % 10;
  return mod(tens - 1 + units, 6) as HoangOcStation;
}

export const isHoangOcBad = (s: HoangOcStation): boolean =>
  s === HoangOcStation.TAM_DIA_SAT || s === HoangOcStation.NGU_THO_TU || s === HoangOcStation.LUC_HOANG_OC;

export interface WeddingYear {
  readonly year: number;
  /** The bride's Kim Lâu (null when neither person is a woman). */
  readonly kimLau: boolean | null;
  /** Either person is in Tam Tai. */
  readonly tamTai: boolean;
  /** The groom's Hoang Ốc is unfavourable (null when neither person is a man). */
  readonly hoangOc: boolean | null;
}

export interface WeddingPerson {
  readonly lunarBirthYear: number;
  readonly male: boolean;
}

/** The next [count] lunar years from [fromYear], each with its folk checks. */
export function weddingYears(a: WeddingPerson, b: WeddingPerson, fromYear: number, count = 3): readonly WeddingYear[] {
  const bride = !a.male ? a : !b.male ? b : null;
  const groom = a.male ? a : b.male ? b : null;
  return Array.from({ length: count }, (_, i) => {
    const year = fromYear + i;
    return Object.freeze({
      year,
      kimLau: bride ? isKimLau(nominalAge(bride.lunarBirthYear, year)) : null,
      tamTai: isTamTai(a.lunarBirthYear, year) || isTamTai(b.lunarBirthYear, year),
      hoangOc: groom ? isHoangOcBad(hoangOcStation(nominalAge(groom.lunarBirthYear, year))) : null,
    });
  });
}

/** A year with none of the three checks against it. */
export const isClearWeddingYear = (y: WeddingYear): boolean => !y.kimLau && !y.tamTai && !y.hoangOc;

import { branchName, listText, mansionName, officerName, stemBranchName, type UiText } from '@/core/ui';
import { TagTone } from '@/designsystem';
import { type Branch, BranchLink, type DayBlock, DayLevel, DayPurpose, type DaySignal, DayTaboo, type LunarDate } from '@/engine';
import type { StringKey } from '@/i18n';

import type { PickPerson } from './goodDaysModel';

/* Words for the good-day picker (P14.2). */

const PURPOSE_NAMES: Readonly<Record<DayPurpose, StringKey>> = {
  [DayPurpose.WEDDING]: 'good_days_purpose_wedding',
  [DayPurpose.OPENING]: 'good_days_purpose_opening',
  [DayPurpose.BUILDING]: 'good_days_purpose_building',
  [DayPurpose.MOVE_IN]: 'good_days_purpose_move_in',
  [DayPurpose.JOURNEY]: 'good_days_purpose_journey',
  [DayPurpose.CONTRACT]: 'good_days_purpose_contract',
  [DayPurpose.NEW_POST]: 'good_days_purpose_new_post',
};
export const purposeName = (t: UiText, purpose: DayPurpose): string => t.tf(PURPOSE_NAMES[purpose]);

const LEVEL_NAMES: Readonly<Record<DayLevel, StringKey>> = {
  [DayLevel.VERY_GOOD]: 'good_days_level_very_good',
  [DayLevel.GOOD]: 'good_days_level_good',
  [DayLevel.USABLE]: 'good_days_level_usable',
};
export const levelName = (t: UiText, level: DayLevel): string => t.tf(LEVEL_NAMES[level]);

export const levelTone = (level: DayLevel): TagTone => {
  switch (level) {
    case DayLevel.VERY_GOOD:
      return TagTone.Gold;
    case DayLevel.GOOD:
      return TagTone.Auspicious;
    case DayLevel.USABLE:
      return TagTone.Neutral;
  }
};

/** "Lan · Giáp Tuất": a person and their birth year. */
export const personLabel = (t: UiText, person: PickPerson): string =>
  t.tf('good_days_person_detail', person.name, stemBranchName(t, person.year));

const AGE_KEYS: Partial<Readonly<Record<BranchLink, StringKey>>> = {
  [BranchLink.TRINE]: 'good_days_reason_age_trine',
  [BranchLink.SIX_HARMONY]: 'good_days_reason_age_harmony',
  [BranchLink.HARM]: 'good_days_reason_age_harm',
  [BranchLink.PUNISHMENT]: 'good_days_reason_age_punishment',
};

/** One reason for or against a day, in a short line. [dayBranch] names the day in age reasons. */
export function signalText(t: UiText, signal: DaySignal, people: readonly PickPerson[], dayBranch: Branch): string {
  switch (signal.kind) {
    case 'spirit':
      return t.tf(signal.auspicious ? 'good_days_reason_spirit_good' : 'good_days_reason_spirit_bad');
    case 'officer':
      return t.tf(signal.value > 0 ? 'good_days_reason_officer_good' : 'good_days_block_officer', officerName(t, signal.officer));
    case 'mansion': {
      const name = mansionName(t, signal.mansion);
      if (signal.specific) return t.tf(signal.value > 0 ? 'good_days_reason_mansion_good' : 'good_days_reason_mansion_bad', name);
      return t.tf(signal.value > 0 ? 'good_days_reason_mansion_lucky' : 'good_days_reason_mansion_unlucky', name);
    }
    case 'age': {
      const person = people[signal.person];
      const key = AGE_KEYS[signal.link];
      if (!person || !key) return '';
      return t.tf(key, branchName(t, dayBranch), person.name, stemBranchName(t, person.year));
    }
  }
}

const TABOO_KEYS: Readonly<Record<DayTaboo, StringKey>> = {
  [DayTaboo.TAM_NUONG]: 'good_days_block_tam_nuong',
  [DayTaboo.NGUYET_KY]: 'good_days_block_nguyet_ky',
  [DayTaboo.DUONG_CONG]: 'good_days_block_duong_cong',
  [DayTaboo.THO_TU]: 'good_days_block_tho_tu',
  [DayTaboo.KHONG_PHONG]: 'good_days_block_khong_phong',
};

/** Why a day is ruled out, in a short line. */
export function blockText(t: UiText, block: DayBlock, people: readonly PickPerson[], dayBranch: Branch): string {
  switch (block.kind) {
    case 'taboo':
      return t.tf(TABOO_KEYS[block.taboo]);
    case 'officer':
      return t.tf('good_days_block_officer', officerName(t, block.officer));
    case 'clash': {
      const person = people[block.person];
      if (!person) return '';
      return t.tf('good_days_block_clash', branchName(t, dayBranch), person.name, stemBranchName(t, person.year));
    }
  }
}

/** "Good hours: Tý, Sửu, …", or a note that none is left. */
export function hoursText(t: UiText, hours: readonly Branch[]): string {
  if (hours.length === 0) return t.tf('good_days_hours_none');
  return t.tf('good_days_hours', listText(t, hours.map((h) => branchName(t, h))));
}

/** "8/11 âm": the lunar day and month only; the list is already grouped by solar month. */
export const lunarDayText = (t: UiText, lunar: LunarDate): string =>
  t.tf(lunar.isLeapMonth ? 'good_days_lunar_leap' : 'good_days_lunar', lunar.day, lunar.month);

/* Display text for the match pages (P13). Arrays are kept in enum order, one item per entry. */

import {
  branchName,
  elementName,
  itemOf,
  mainStarName,
  naYinName,
  planetName,
  aspectName,
  stemBranchName,
  stemName,
  type UiText,
} from '@/core/ui';
import { InsightSource, OrtusColors, TagTone } from '@/designsystem';
import {
  AspectKind,
  BranchLink,
  Dimension,
  DimensionLevel,
  ElementBond,
  Koota,
  ManglikMatch,
  MatchDosha,
  MatchSystem,
  type BranchBond,
  type Element,
  type HouseMansion,
  type MainStar,
  type NaYinBond,
  type Signal,
  type SignalReason,
  type StemBond,
  type StemBranch,
} from '@/engine';
import type { StringKey } from '@/i18n';

import type { MatchReading } from './matchReading';

export function dimensionName(t: UiText, d: Dimension, romantic: boolean): string {
  switch (d) {
    case Dimension.EMOTION:
      return t.tf('match_dim_emotion');
    case Dimension.COMMUNICATION:
      return t.tf('match_dim_communication');
    case Dimension.PASSION:
      return t.tf(romantic ? 'match_dim_passion' : 'match_dim_passion_shared');
    case Dimension.COMMITMENT:
      return t.tf(romantic ? 'match_dim_commitment' : 'match_dim_commitment_trust');
    case Dimension.GROWTH:
      return t.tf('match_dim_growth');
  }
}

const LEVEL_KEYS: Readonly<Record<DimensionLevel, StringKey>> = {
  [DimensionLevel.VERY_GOOD]: 'match_level_very_good',
  [DimensionLevel.GOOD]: 'match_level_good',
  [DimensionLevel.NURTURE]: 'match_level_nurture',
  [DimensionLevel.CHALLENGING]: 'match_level_challenging',
};

export const dimensionLevelName = (t: UiText, level: DimensionLevel): string => t.tf(LEVEL_KEYS[level]);

const LEVEL_TONES: Readonly<Record<DimensionLevel, TagTone>> = {
  [DimensionLevel.VERY_GOOD]: TagTone.Auspicious,
  [DimensionLevel.GOOD]: TagTone.Auspicious,
  [DimensionLevel.NURTURE]: TagTone.Gold,
  [DimensionLevel.CHALLENGING]: TagTone.Inauspicious,
};

export const levelTone = (level: DimensionLevel): TagTone => LEVEL_TONES[level];

const SYSTEM_KEYS: Readonly<Record<MatchSystem, StringKey>> = {
  [MatchSystem.WESTERN]: 'match_sys_western',
  [MatchSystem.BAZI]: 'match_sys_bazi',
  [MatchSystem.ZIWEI]: 'match_sys_ziwei',
  [MatchSystem.VEDIC]: 'match_sys_vedic',
  [MatchSystem.FOLK]: 'match_sys_folk',
};

export const systemName = (t: UiText, s: MatchSystem): string => t.tf(SYSTEM_KEYS[s]);

/** The design system has three source colours: sky systems share one, Chinese-calendar ones another. */
const SYSTEM_SOURCES: Readonly<Record<MatchSystem, InsightSource>> = {
  [MatchSystem.WESTERN]: InsightSource.Astrology,
  [MatchSystem.BAZI]: InsightSource.BatTu,
  [MatchSystem.ZIWEI]: InsightSource.TuVi,
  [MatchSystem.VEDIC]: InsightSource.Astrology,
  [MatchSystem.FOLK]: InsightSource.BatTu,
};

export const systemSource = (s: MatchSystem): InsightSource => SYSTEM_SOURCES[s];

/** Green for a support, red for a tension, muted near zero. */
export const signalColor = (value: number): string =>
  value >= 0.3 ? OrtusColors.auspicious.content : value <= -0.3 ? OrtusColors.inauspicious.content : OrtusColors.textMuted;

export function elementBondWord(t: UiText, bond: ElementBond): string {
  if (bond === ElementBond.SAME) return t.tf('match_bond_same');
  return t.tf(bond === ElementBond.GENERATES || bond === ElementBond.GENERATED_BY ? 'match_bond_generates' : 'match_bond_controls');
}

const LINK_KEYS: Readonly<Record<BranchLink, StringKey>> = {
  [BranchLink.SIX_HARMONY]: 'match_link_six_harmony',
  [BranchLink.TRINE]: 'match_link_trine',
  [BranchLink.CLASH]: 'match_link_clash',
  [BranchLink.HARM]: 'match_link_harm',
  [BranchLink.PUNISHMENT]: 'match_link_punishment',
  [BranchLink.DESTRUCTION]: 'match_link_destruction',
};

export const linkWords = (t: UiText, links: readonly BranchLink[]): string =>
  links.length === 0 ? t.tf('match_link_none') : links.map((l) => t.tf(LINK_KEYS[l])).join(', ');

const KOOTA_KEYS: Readonly<Record<Koota, StringKey>> = {
  [Koota.VARNA]: 'match_koota_varna',
  [Koota.VASHYA]: 'match_koota_vashya',
  [Koota.TARA]: 'match_koota_tara',
  [Koota.YONI]: 'match_koota_yoni',
  [Koota.GRAHA_MAITRI]: 'match_koota_graha_maitri',
  [Koota.GANA]: 'match_koota_gana',
  [Koota.BHAKOOT]: 'match_koota_bhakoot',
  [Koota.NADI]: 'match_koota_nadi',
};

export const kootaName = (t: UiText, k: Koota): string => t.tf(KOOTA_KEYS[k]);

const DOSHA_KEYS: Readonly<Record<MatchDosha, StringKey>> = {
  [MatchDosha.NADI]: 'match_dosha_nadi',
  [MatchDosha.BHAKOOT]: 'match_dosha_bhakoot',
  [MatchDosha.GANA]: 'match_dosha_gana',
};

export const doshaText = (t: UiText, d: MatchDosha, cancelled: boolean): string =>
  t.tf(cancelled ? 'match_sig_dosha_cancelled' : 'match_sig_dosha', t.tf(DOSHA_KEYS[d]));

const MANGLIK_KEYS: Readonly<Record<ManglikMatch, StringKey>> = {
  [ManglikMatch.ONE]: 'match_sig_manglik_one',
  [ManglikMatch.BOTH]: 'match_sig_manglik_both',
  [ManglikMatch.NEITHER]: 'match_sig_manglik_neither',
};

export const manglikText = (t: UiText, m: ManglikMatch): string => t.tf(MANGLIK_KEYS[m]);

export const starList = (t: UiText, stars: readonly MainStar[]): string => stars.map((s) => mainStarName(t, s)).join(', ');

const DIMENSION_SLUGS: Readonly<Record<Dimension, readonly [string, string]>> = {
  [Dimension.EMOTION]: ['emotion', 'emotion'],
  [Dimension.COMMUNICATION]: ['communication', 'communication'],
  [Dimension.PASSION]: ['passion', 'passion_shared'],
  [Dimension.COMMITMENT]: ['commitment', 'commitment_trust'],
  [Dimension.GROWTH]: ['growth', 'growth'],
};

const LEVEL_SLUGS: Readonly<Record<DimensionLevel, string>> = {
  [DimensionLevel.VERY_GOOD]: 'very_good',
  [DimensionLevel.GOOD]: 'good',
  [DimensionLevel.NURTURE]: 'nurture',
  [DimensionLevel.CHALLENGING]: 'challenging',
};

/** The written explanation of a level, worded for romantic or other bonds. */
export const levelTextKey = (d: Dimension, level: DimensionLevel, romantic: boolean): StringKey =>
  `match_level_text_${DIMENSION_SLUGS[d][romantic ? 0 : 1]}_${LEVEL_SLUGS[level]}` as StringKey;

export const levelText = (t: UiText, d: Dimension, level: DimensionLevel, romantic: boolean): string =>
  t.tf(levelTextKey(d, level, romantic));

const ELEMENT_SLUGS: readonly string[] = ['wood', 'fire', 'earth', 'metal', 'water'];

/** The couple tagline; [couple] is already in element order. */
export const coupleTagKey = ([a, b]: readonly [Element, Element]): StringKey =>
  `match_couple_tag_${ELEMENT_SLUGS[a]}_${ELEMENT_SLUGS[b]}` as StringKey;

export const coupleTag = (t: UiText, couple: readonly [Element, Element]): string => t.tf(coupleTagKey(couple));

const KOOTA_MEANINGS: Readonly<Record<Koota, StringKey>> = {
  [Koota.VARNA]: 'match_koota_meaning_varna',
  [Koota.VASHYA]: 'match_koota_meaning_vashya',
  [Koota.TARA]: 'match_koota_meaning_tara',
  [Koota.YONI]: 'match_koota_meaning_yoni',
  [Koota.GRAHA_MAITRI]: 'match_koota_meaning_graha_maitri',
  [Koota.GANA]: 'match_koota_meaning_gana',
  [Koota.BHAKOOT]: 'match_koota_meaning_bhakoot',
  [Koota.NADI]: 'match_koota_meaning_nadi',
};

export const kootaMeaning = (t: UiText, k: Koota): string => t.tf(KOOTA_MEANINGS[k]);

const ASPECT_MEANINGS: Readonly<Record<AspectKind, StringKey>> = {
  [AspectKind.CONJUNCTION]: 'match_aspect_meaning_conjunction',
  [AspectKind.SEXTILE]: 'match_aspect_meaning_sextile',
  [AspectKind.SQUARE]: 'match_aspect_meaning_square',
  [AspectKind.TRINE]: 'match_aspect_meaning_trine',
  [AspectKind.OPPOSITION]: 'match_aspect_meaning_opposition',
};

export const aspectMeaning = (t: UiText, kind: AspectKind): string => t.tf(ASPECT_MEANINGS[kind]);

const DOSHA_MEANINGS: Readonly<Record<MatchDosha, StringKey>> = {
  [MatchDosha.NADI]: 'match_dosha_meaning_nadi',
  [MatchDosha.BHAKOOT]: 'match_dosha_meaning_bhakoot',
  [MatchDosha.GANA]: 'match_dosha_meaning_gana',
};

export const doshaMeaning = (t: UiText, d: MatchDosha): string => t.tf(DOSHA_MEANINGS[d]);

/** "Fire meets Water", or "Both Fire". */
export const coupleLabel = (t: UiText, [a, b]: readonly [Element, Element]): string =>
  a === b ? t.tf('match_couple_same', elementName(t, a)) : t.tf('match_couple', elementName(t, a), elementName(t, b));

/** "Hợi – Tuất bình hòa", from the folk years (by Tết). */
export const branchBondText = (t: UiText, bond: BranchBond, a: StemBranch, b: StemBranch): string =>
  t.tf('match_branch_bond', branchName(t, a.branch), branchName(t, b.branch), itemOf(t.ta('match_branch_bonds'), bond));

/** Year stems of the folk years: they combine, or how their elements meet. */
export const yearStemsText = (t: UiText, bond: StemBond, a: StemBranch, b: StemBranch): string =>
  bond.combines
    ? t.tf('match_sig_year_stems_combine', stemName(t, a.stem), stemName(t, b.stem))
    : t.tf('match_sig_year_stems', stemName(t, a.stem), stemName(t, b.stem), elementBondWord(t, bond.elements));

/** Nạp âm of the folk years: the same sound, or how the two sounds' elements meet. */
export const naYinText = (t: UiText, bond: NaYinBond, a: StemBranch, b: StemBranch): string =>
  bond.sameSound
    ? t.tf('match_nayin_same', naYinName(t, a))
    : t.tf('match_sig_nayin', naYinName(t, a), naYinName(t, b), elementBondWord(t, bond.elements));

export const mansionText = (t: UiText, mansion: HouseMansion): string =>
  t.tf('match_mansion', itemOf(t.ta('match_mansions'), mansion), itemOf(t.ta('match_mansion_glosses'), mansion));

/** Languages that capitalise nouns keep the aspect name as it is; others lowercase it mid-sentence. */
const CAPITALISED_NOUNS = new Set(['de']);

const aspectInSentence = (t: UiText, kind: AspectKind): string => {
  const name = aspectName(t, kind);
  return CAPITALISED_NOUNS.has(t.language.split('-')[0]!) ? name : name.toLocaleLowerCase(t.language);
};

/** One line saying what a signal rests on, with both people named where it matters. */
export const signalText = (t: UiText, s: Signal, r: MatchReading): string => reasonText(t, s.reason, r);

export function reasonText(t: UiText, reason: SignalReason, r: MatchReading): string {
  const a = r.first;
  const b = r.second;
  switch (reason.kind) {
    case 'aspect':
      return t.tf(
        'match_sig_aspect',
        a.name,
        planetName(t, reason.aspect.first),
        aspectInSentence(t, reason.aspect.kind),
        b.name,
        planetName(t, reason.aspect.second),
      );
    case 'overlay': {
      const [from, to] = reason.firstInSecond ? [a, b] : [b, a];
      return t.tf('match_sig_overlay', from.name, planetName(t, reason.overlay.planet), to.name, String(reason.overlay.house));
    }
    case 'dayMasters':
      return reason.bond.combines
        ? t.tf('match_sig_day_masters_combine', stemName(t, a.dayPillar.stem), stemName(t, b.dayPillar.stem))
        : t.tf('match_sig_day_masters', stemName(t, a.dayPillar.stem), stemName(t, b.dayPillar.stem), elementBondWord(t, reason.bond.elements));
    case 'spousePalaces':
      return t.tf('match_sig_spouse_palaces', branchName(t, a.dayPillar.branch), branchName(t, b.dayPillar.branch), linkWords(t, reason.links));
    case 'crossPillars':
      return t.tf('match_sig_cross_pillars', String(reason.harmonies), String(reason.tensions));
    case 'spouseStar': {
      const [star, of] = reason.firstIsSecondsStar ? [a, b] : [b, a];
      return t.tf('match_sig_spouse_star', star.name, of.name);
    }
    case 'feeds': {
      const [giver, taker] = reason.firstFeedsSecond ? [a, b] : [b, a];
      return t.tf('match_sig_feeds', giver.name, taker.name, elementName(t, taker.usefulElement));
    }
    case 'luck':
      return t.tf(
        'match_sig_luck',
        a.luck ? stemBranchName(t, a.luck) : '–',
        b.luck ? stemBranchName(t, b.luck) : '–',
        linkWords(t, reason.links),
      );
    case 'truyenTinh': {
      const [from, to] = reason.firstSpouseInSecondLife ? [a, b] : [b, a];
      return t.tf('match_sig_truyen_tinh', from.name, to.name, starList(t, reason.stars));
    }
    case 'sharedLife':
      return t.tf('match_sig_shared_life', starList(t, reason.stars));
    case 'lifeElements':
      return t.tf('match_sig_life_elements', elementBondWord(t, reason.bond));
    case 'bureaus':
      return t.tf('match_sig_bureaus', elementBondWord(t, reason.bond));
    case 'koota':
      return t.tf('match_sig_koota', kootaName(t, reason.koota), String(reason.points), String(reason.max));
    case 'dosha':
      return doshaText(t, reason.dosha, reason.cancelled);
    case 'manglik':
      return manglikText(t, reason.match);
    case 'naYin':
      return naYinText(t, reason.bond, a.lunarYear, b.lunarYear);
    case 'yearStems':
      return yearStemsText(t, reason.bond, a.lunarYear, b.lunarYear);
    case 'yearBranches':
      return branchBondText(t, reason.bond, a.lunarYear, b.lunarYear);
    case 'mansion':
      return mansionText(t, reason.mansion);
    case 'weddingYears':
      return t.tf('match_sig_wedding_years', String(reason.clearYears), String(reason.of));
  }
}

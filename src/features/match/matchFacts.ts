import type { MatchBond } from '@/core/data';
import { Relationship, type BirthProfile } from '@/core/model';
import { stemBranchName, uiTextIn, type UiText } from '@/core/ui';
import { isClearWeddingYear, type Signal } from '@/engine';
import { grahaName } from '@/features/charts/vedicText';

import type { MatchReading, PairSide } from './matchReading';
import {
  coupleLabel,
  coupleTag,
  dimensionLevelName,
  dimensionName,
  doshaText,
  kootaName,
  manglikText,
  signalText,
  systemName,
} from './matchText';

/**
 * A pair's findings as plain-text facts for the AI match reading. RN-only (P13).
 *
 * The frame is English for the model; the names are in the reader's language (see [matchFacts]).
 * The two people are "A" (the owner) and "B": never a name, a birth place, a birth date or a clock
 * time. Pillars, stars and dashas are derived from the birth data, which the
 * AI consent discloses.
 */

const BONDS: Readonly<Record<Relationship, MatchBond>> = {
  [Relationship.PARTNER]: 'partner',
  [Relationship.SPOUSE]: 'spouse',
  [Relationship.FRIEND]: 'friend',
  [Relationship.COLLEAGUE]: 'colleague',
  [Relationship.FAMILY]: 'family',
};

export const matchBond = (r: Relationship): MatchBond => BONDS[r];

/** Signals listed per dimension in the facts (they come strongest first). */
const MAX_SIGNALS_PER_DIMENSION = 8;

const anonymous = (side: PairSide, letter: string): PairSide => ({ ...side, name: letter });

/** "+" supports, "−" asks for care, "~" leans neither way. */
const mark = (s: Signal): string => (s.value >= 0.3 ? '+' : s.value <= -0.3 ? '−' : '~');

function periods(t: UiText, side: PairSide): string {
  if (!side.luck) return t.tf('match_bazi_no_luck', side.name);
  const luck = stemBranchName(t, side.luck);
  return side.dasha === null
    ? t.tf('match_timing_luck_no_dasha', side.name, luck)
    : t.tf('match_timing_luck', side.name, luck, grahaName(t, side.dasha));
}

/**
 * [language] is the reading's: names (planets, stems and branches, Na Yin, stars, kootas) come in
 * the reader's own terms, so the model does not translate them itself and get them wrong. The
 * frame (labels, signs) stays English.
 */
export function matchFacts(reading: MatchReading, language: string): string {
  const t = uiTextIn(language);
  const r: MatchReading = { ...reading, first: anonymous(reading.first, 'A'), second: anonymous(reading.second, 'B') };
  const lines: string[] = [
    `Bond: ${matchBond(r.relationship)}. A is the reader, B the other person.`,
    `Day-master elements (BaZi): ${coupleLabel(t, r.couple)}. ${coupleTag(t, r.couple)}`,
    `Birth times: ${r.first.hasTime && r.second.hasTime ? 'both known' : 'not both known (no houses or Tu Vi)'}.`,
    '',
    'Dimensions (level; systems leaning positive of systems that speak). Signals: + supports, − asks for care.',
  ];
  for (const d of r.dimensions.dimensions) {
    lines.push(
      `- ${dimensionName(t, d.dimension, r.romantic)}: ${dimensionLevelName(t, d.level)} (${d.agreeing} of ${d.available})`,
    );
    // Strongest first; a cap keeps the facts well inside the proxy's size limit.
    for (const s of d.signals.slice(0, MAX_SIGNALS_PER_DIMENSION)) {
      lines.push(`  ${mark(s)} ${systemName(t, s.system)}: ${signalText(t, s, r)}`);
    }
  }
  lines.push('', 'Clearest strengths:');
  for (const s of r.dimensions.strengths) lines.push(`- ${systemName(t, s.system)}: ${signalText(t, s, r)}`);
  lines.push('Clearest points of care:');
  for (const s of r.dimensions.cares) lines.push(`- ${systemName(t, s.system)}: ${signalText(t, s, r)}`);
  lines.push(
    '',
    `Ashtakoot kootas (no total is shown): ${r.vedic.ashtakoot.kootas.map((k) => `${kootaName(t, k.koota)} ${k.points}/${k.max}`).join(', ')}.`,
    `Doshas: ${r.vedic.ashtakoot.doshas.length === 0 ? 'none' : r.vedic.ashtakoot.doshas.map((d) => doshaText(t, d.dosha, d.cancelled)).join('; ')}.`,
    `Manglik: ${manglikText(t, r.vedic.manglik)}.`,
    '',
    `Current periods: ${periods(t, r.first)}; ${periods(t, r.second)}.`,
  );
  if (r.wedding) {
    const years = r.wedding.map((y) => {
      if (isClearWeddingYear(y)) return `${y.year} ${t.tf('match_wedding_clear')}`;
      const blocks = [
        y.kimLau ? t.tf('match_wedding_kim_lau') : null,
        y.tamTai ? t.tf('match_wedding_tam_tai') : null,
        y.hoangOc ? t.tf('match_wedding_hoang_oc') : null,
      ].filter(Boolean);
      return `${y.year} ${blocks.join(', ')}`;
    });
    lines.push(`Wedding years ahead (Vietnamese folk checks): ${years.join('; ')}.`);
  }
  return lines.join('\n');
}

/** FNV-1a, 32 bits: an opaque key, so no birth data is readable from the store. */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const birthKey = (p: BirthProfile): string =>
  JSON.stringify([p.date, p.clock, p.place.latitude, p.place.longitude, p.place.zoneId, p.gender, p.enteredAsLunar]);

/**
 * The pair's id for kept readings and unlocks: both birth data and the bond, so it changes only
 * when those do — not with the date (wedding years, luck pillars) or an app update. Names are left
 * out, so renaming someone keeps their readings.
 */
export const matchPairKey = (owner: BirthProfile, other: BirthProfile, relationship: Relationship): string =>
  fnv(`${birthKey(owner)}|${birthKey(other)}|${relationship}`);

import { zodiacSignNameOf, type UiText } from '@/core/ui';
import { Dignity, Gana, Graha, toCivil, Varga, Yoga, Yoni, type VedicPoint, type YogaMatch } from '@/engine';
import type { StringKey } from '@/i18n';

import type { VedicView } from './model/chartViews';

/** Vedic page words; every one goes through i18n. RN-only. */

const GRAHA_KEY: Record<Graha, StringKey> = {
  [Graha.SUN]: 'vedic_graha_sun',
  [Graha.MOON]: 'vedic_graha_moon',
  [Graha.MARS]: 'vedic_graha_mars',
  [Graha.MERCURY]: 'vedic_graha_mercury',
  [Graha.JUPITER]: 'vedic_graha_jupiter',
  [Graha.VENUS]: 'vedic_graha_venus',
  [Graha.SATURN]: 'vedic_graha_saturn',
  [Graha.RAHU]: 'vedic_graha_rahu',
  [Graha.KETU]: 'vedic_graha_ketu',
};

const GRAHA_SHORT_KEY: Record<Graha, StringKey> = {
  [Graha.SUN]: 'vedic_graha_short_sun',
  [Graha.MOON]: 'vedic_graha_short_moon',
  [Graha.MARS]: 'vedic_graha_short_mars',
  [Graha.MERCURY]: 'vedic_graha_short_mercury',
  [Graha.JUPITER]: 'vedic_graha_short_jupiter',
  [Graha.VENUS]: 'vedic_graha_short_venus',
  [Graha.SATURN]: 'vedic_graha_short_saturn',
  [Graha.RAHU]: 'vedic_graha_short_rahu',
  [Graha.KETU]: 'vedic_graha_short_ketu',
};

const NAKSHATRA_KEYS: readonly StringKey[] = [
  'vedic_nakshatra_01', 'vedic_nakshatra_02', 'vedic_nakshatra_03', 'vedic_nakshatra_04', 'vedic_nakshatra_05',
  'vedic_nakshatra_06', 'vedic_nakshatra_07', 'vedic_nakshatra_08', 'vedic_nakshatra_09', 'vedic_nakshatra_10',
  'vedic_nakshatra_11', 'vedic_nakshatra_12', 'vedic_nakshatra_13', 'vedic_nakshatra_14', 'vedic_nakshatra_15',
  'vedic_nakshatra_16', 'vedic_nakshatra_17', 'vedic_nakshatra_18', 'vedic_nakshatra_19', 'vedic_nakshatra_20',
  'vedic_nakshatra_21', 'vedic_nakshatra_22', 'vedic_nakshatra_23', 'vedic_nakshatra_24', 'vedic_nakshatra_25',
  'vedic_nakshatra_26', 'vedic_nakshatra_27',
];

const DIGNITY_KEY: Record<Dignity, StringKey> = {
  [Dignity.EXALTED]: 'vedic_dignity_exalted',
  [Dignity.MOOLATRIKONA]: 'vedic_dignity_moolatrikona',
  [Dignity.OWN]: 'vedic_dignity_own',
  [Dignity.FRIEND]: 'vedic_dignity_friend',
  [Dignity.NEUTRAL]: 'vedic_dignity_neutral',
  [Dignity.ENEMY]: 'vedic_dignity_enemy',
  [Dignity.DEBILITATED]: 'vedic_dignity_debilitated',
};

const GANA_KEY: Record<Gana, StringKey> = {
  [Gana.DEVA]: 'vedic_gana_deva',
  [Gana.MANUSHYA]: 'vedic_gana_manushya',
  [Gana.RAKSHASA]: 'vedic_gana_rakshasa',
};

const YONI_KEY: Record<Yoni, StringKey> = {
  [Yoni.HORSE]: 'vedic_yoni_horse',
  [Yoni.ELEPHANT]: 'vedic_yoni_elephant',
  [Yoni.SHEEP]: 'vedic_yoni_sheep',
  [Yoni.SERPENT]: 'vedic_yoni_serpent',
  [Yoni.DOG]: 'vedic_yoni_dog',
  [Yoni.CAT]: 'vedic_yoni_cat',
  [Yoni.RAT]: 'vedic_yoni_rat',
  [Yoni.COW]: 'vedic_yoni_cow',
  [Yoni.BUFFALO]: 'vedic_yoni_buffalo',
  [Yoni.TIGER]: 'vedic_yoni_tiger',
  [Yoni.DEER]: 'vedic_yoni_deer',
  [Yoni.MONKEY]: 'vedic_yoni_monkey',
  [Yoni.MONGOOSE]: 'vedic_yoni_mongoose',
  [Yoni.LION]: 'vedic_yoni_lion',
};

const YOGA_KEY: Record<Yoga, StringKey> = {
  [Yoga.RUCHAKA]: 'vedic_yoga_ruchaka',
  [Yoga.BHADRA]: 'vedic_yoga_bhadra',
  [Yoga.HAMSA]: 'vedic_yoga_hamsa',
  [Yoga.MALAVYA]: 'vedic_yoga_malavya',
  [Yoga.SASA]: 'vedic_yoga_sasa',
  [Yoga.KENDRA_TRIKONA_RAJA]: 'vedic_yoga_kendra_trikona_raja',
  [Yoga.NEECHA_BHANGA_RAJA]: 'vedic_yoga_neecha_bhanga_raja',
  [Yoga.VIPAREETA_RAJA]: 'vedic_yoga_vipareeta_raja',
  [Yoga.DHANA]: 'vedic_yoga_dhana',
  [Yoga.LAKSHMI]: 'vedic_yoga_lakshmi',
  [Yoga.GAJAKESARI]: 'vedic_yoga_gajakesari',
  [Yoga.SUNAPHA]: 'vedic_yoga_sunapha',
  [Yoga.ANAPHA]: 'vedic_yoga_anapha',
  [Yoga.DURUDHARA]: 'vedic_yoga_durudhara',
  [Yoga.KEMADRUMA]: 'vedic_yoga_kemadruma',
  [Yoga.BUDHADITYA]: 'vedic_yoga_budhaditya',
  [Yoga.KALA_SARPA]: 'vedic_yoga_kala_sarpa',
  [Yoga.MANGLIK]: 'vedic_yoga_manglik',
  [Yoga.PITRU]: 'vedic_yoga_pitru',
};

const VARGA_KEY: Partial<Record<Varga, readonly [StringKey, StringKey]>> = {
  [Varga.D1]: ['vedic_varga_d1', 'vedic_varga_d1_hint'],
  [Varga.D9]: ['vedic_varga_d9', 'vedic_varga_d9_hint'],
  [Varga.D10]: ['vedic_varga_d10', 'vedic_varga_d10_hint'],
};

/** Glossary entries, in reading order. */
export const VEDIC_TERMS: readonly StringKey[] = [
  'vedic_term_lagna',
  'vedic_term_rashi',
  'vedic_term_graha',
  'vedic_term_nakshatra',
  'vedic_term_pada',
  'vedic_term_dasha',
  'vedic_term_varga',
  'vedic_term_vargottama',
  'vedic_term_karaka',
  'vedic_term_yoga',
];

const pad2 = (n: number): string => String(n).padStart(2, '0');

const NAKSHATRA_SYMBOL_KEYS = Array.from({ length: 27 }, (_, i) => `vedic_nakshatra_symbol_${pad2(i + 1)}`) as StringKey[];
const NAKSHATRA_DESC_KEYS = Array.from({ length: 27 }, (_, i) => `vedic_nakshatra_desc_${pad2(i + 1)}`) as StringKey[];

const YOGA_DESC_KEY: Record<Yoga, StringKey> = {
  [Yoga.RUCHAKA]: 'vedic_yoga_desc_ruchaka',
  [Yoga.BHADRA]: 'vedic_yoga_desc_bhadra',
  [Yoga.HAMSA]: 'vedic_yoga_desc_hamsa',
  [Yoga.MALAVYA]: 'vedic_yoga_desc_malavya',
  [Yoga.SASA]: 'vedic_yoga_desc_sasa',
  [Yoga.KENDRA_TRIKONA_RAJA]: 'vedic_yoga_desc_kendra_trikona_raja',
  [Yoga.NEECHA_BHANGA_RAJA]: 'vedic_yoga_desc_neecha_bhanga_raja',
  [Yoga.VIPAREETA_RAJA]: 'vedic_yoga_desc_vipareeta_raja',
  [Yoga.DHANA]: 'vedic_yoga_desc_dhana',
  [Yoga.LAKSHMI]: 'vedic_yoga_desc_lakshmi',
  [Yoga.GAJAKESARI]: 'vedic_yoga_desc_gajakesari',
  [Yoga.SUNAPHA]: 'vedic_yoga_desc_sunapha',
  [Yoga.ANAPHA]: 'vedic_yoga_desc_anapha',
  [Yoga.DURUDHARA]: 'vedic_yoga_desc_durudhara',
  [Yoga.KEMADRUMA]: 'vedic_yoga_desc_kemadruma',
  [Yoga.BUDHADITYA]: 'vedic_yoga_desc_budhaditya',
  [Yoga.KALA_SARPA]: 'vedic_yoga_desc_kala_sarpa',
  [Yoga.MANGLIK]: 'vedic_yoga_desc_manglik',
  [Yoga.PITRU]: 'vedic_yoga_desc_pitru',
};

/** What each of the seven karaka grahas signifies (no entry for the nodes). */
const GRAHA_MEANING_KEY: Partial<Record<Graha, StringKey>> = {
  [Graha.SUN]: 'vedic_graha_meaning_sun',
  [Graha.MOON]: 'vedic_graha_meaning_moon',
  [Graha.MARS]: 'vedic_graha_meaning_mars',
  [Graha.MERCURY]: 'vedic_graha_meaning_mercury',
  [Graha.JUPITER]: 'vedic_graha_meaning_jupiter',
  [Graha.VENUS]: 'vedic_graha_meaning_venus',
  [Graha.SATURN]: 'vedic_graha_meaning_saturn',
};

export const nakshatraSymbol = (t: UiText, index: number): string => t.tf(NAKSHATRA_SYMBOL_KEYS[index]!);
export const nakshatraDescription = (t: UiText, index: number): string => t.tf(NAKSHATRA_DESC_KEYS[index]!);
export const yogaDescription = (t: UiText, y: Yoga): string => t.tf(YOGA_DESC_KEY[y]);
export const grahaMeaning = (t: UiText, g: Graha): string | null => {
  const key = GRAHA_MEANING_KEY[g];
  return key ? t.tf(key) : null;
};

export const grahaName = (t: UiText, g: Graha): string => t.tf(GRAHA_KEY[g]);
export const grahaShort = (t: UiText, g: Graha): string => t.tf(GRAHA_SHORT_KEY[g]);
export const nakshatraName = (t: UiText, index: number): string => t.tf(NAKSHATRA_KEYS[index]!);
export const dignityName = (t: UiText, d: Dignity): string => t.tf(DIGNITY_KEY[d]);
export const ganaName = (t: UiText, g: Gana): string => t.tf(GANA_KEY[g]);
export const yoniName = (t: UiText, y: Yoni): string => t.tf(YONI_KEY[y]);
export const yogaName = (t: UiText, y: Yoga): string => t.tf(YOGA_KEY[y]);
export const vargaName = (t: UiText, v: Varga): string => t.tf(VARGA_KEY[v]![0]);
export const vargaHint = (t: UiText, v: Varga): string => t.tf(VARGA_KEY[v]![1]);

/** Calendar year of Julian date [jd]. */
export const yearOfJd = (jd: number): number => toCivil(Math.floor(jd + 0.5)).year;

/** "Libra 12° · Swati 3" for a sidereal point. */
export function pointText(t: UiText, p: VedicPoint): string {
  return t.tf(
    'vedic_graha_position',
    zodiacSignNameOf(t, p.sign),
    Math.floor(p.degree),
    nakshatraName(t, p.nakshatra.nakshatra),
    p.nakshatra.pada,
  );
}

/** Hub headline: rising sign and Moon nakshatra (Moon only without a birth time). */
export function vedicHeadline(t: UiText, vedic: VedicView): string {
  const moon = vedic.chart.grahas.get(Graha.MOON)!;
  const nak = nakshatraName(t, moon.nakshatra.nakshatra);
  return vedic.chart.lagna
    ? t.tf('vedic_hub_title', zodiacSignNameOf(t, vedic.chart.lagna.sign), nak)
    : t.tf('vedic_hub_title_no_time', nak);
}

/** Hub summary: the mahadasha running now and when it ends. */
export function vedicSummary(t: UiText, vedic: VedicView): string {
  const now = vedic.currentDasha;
  return now ? t.tf('vedic_hub_subtitle', grahaName(t, now.mahadasha.lord), yearOfJd(now.mahadasha.endJd)) : '';
}

/** Why a yoga is there: its grahas, then the houses (or "from the Moon"). */
export function yogaBasis(t: UiText, m: YogaMatch): string {
  const parts = [m.grahas.map((g) => grahaName(t, g)).join(', ')];
  if (m.houses.length > 0) parts.push(t.tf('vedic_yoga_houses', m.houses.join(', ')));
  if (m.fromMoon) parts.push(t.tf('vedic_yoga_from_moon'));
  return parts.join(' · ');
}

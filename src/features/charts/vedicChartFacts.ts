import { Gender } from '@/core/model';
import {
  Dignity,
  Gana,
  Graha,
  GRAHAS,
  houseFrom,
  Karaka,
  NAKSHATRA_INFO,
  rashiLord,
  signFrom,
  Varga,
  vargaSign,
  Yoga,
  Yoni,
  type VedicPoint,
} from '@/engine';

import type { VedicView } from './model/chartViews';
import { yearOfJd } from './vedicText';

/**
 * The Vedic chart as plain-text facts for the AI reading (the brief's `{user_chart_data}`). RN-only.
 *
 * Written in English for the model, whatever the app language (the reading itself comes back in
 * the owner's language). Carries placements, karakas, yogas and the dasha years only: never a
 * name, a birth place, a birth date or a clock time.
 */

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha',
  'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula',
  'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];
const GRAHA_NAMES: Record<Graha, string> = {
  [Graha.SUN]: 'Sun',
  [Graha.MOON]: 'Moon',
  [Graha.MARS]: 'Mars',
  [Graha.MERCURY]: 'Mercury',
  [Graha.JUPITER]: 'Jupiter',
  [Graha.VENUS]: 'Venus',
  [Graha.SATURN]: 'Saturn',
  [Graha.RAHU]: 'Rahu',
  [Graha.KETU]: 'Ketu',
};
const DIGNITY: Record<Dignity, string> = {
  [Dignity.EXALTED]: 'exalted',
  [Dignity.MOOLATRIKONA]: 'moolatrikona',
  [Dignity.OWN]: 'own sign',
  [Dignity.FRIEND]: 'friendly sign',
  [Dignity.NEUTRAL]: 'neutral sign',
  [Dignity.ENEMY]: 'enemy sign',
  [Dignity.DEBILITATED]: 'debilitated',
};
const YOGA_NAMES: Record<Yoga, string> = {
  [Yoga.RUCHAKA]: 'Ruchaka Yoga',
  [Yoga.BHADRA]: 'Bhadra Yoga',
  [Yoga.HAMSA]: 'Hamsa Yoga',
  [Yoga.MALAVYA]: 'Malavya Yoga',
  [Yoga.SASA]: 'Sasa Yoga',
  [Yoga.KENDRA_TRIKONA_RAJA]: 'Kendra-Trikona Raja Yoga',
  [Yoga.NEECHA_BHANGA_RAJA]: 'Neecha Bhanga Raja Yoga',
  [Yoga.VIPAREETA_RAJA]: 'Vipareeta Raja Yoga',
  [Yoga.DHANA]: 'Dhana Yoga',
  [Yoga.LAKSHMI]: 'Lakshmi Yoga',
  [Yoga.GAJAKESARI]: 'Gajakesari Yoga',
  [Yoga.SUNAPHA]: 'Sunapha Yoga',
  [Yoga.ANAPHA]: 'Anapha Yoga',
  [Yoga.DURUDHARA]: 'Durudhara Yoga',
  [Yoga.KEMADRUMA]: 'Kemadruma Yoga',
  [Yoga.BUDHADITYA]: 'Budhaditya Yoga',
  [Yoga.KALA_SARPA]: 'Kala Sarpa Dosha',
  [Yoga.MANGLIK]: 'Manglik Dosha',
  [Yoga.PITRU]: 'Pitru Dosha',
};
const GANA: Record<Gana, string> = { [Gana.DEVA]: 'Deva', [Gana.MANUSHYA]: 'Manushya', [Gana.RAKSHASA]: 'Rakshasa' };
const KARAKAS: readonly [Karaka, string][] = [
  [Karaka.ATMA, 'Atmakaraka (AK)'],
  [Karaka.AMATYA, 'Amatyakaraka'],
  [Karaka.BHRATRI, 'Bhratrikaraka'],
  [Karaka.MATRI, 'Matrikaraka'],
  [Karaka.PUTRA, 'Putrakaraka'],
  [Karaka.GNATI, 'Gnatikaraka'],
  [Karaka.DARA, 'Darakaraka (DK)'],
];

const sign = (s: number): string => SIGNS[((s % 12) + 12) % 12]!;
const yoni = (y: Yoni): string => Yoni[y]!.charAt(0) + Yoni[y]!.slice(1).toLowerCase();

function degreeText(degree: number): string {
  const whole = Math.floor(degree);
  return `${whole}°${String(Math.floor((degree - whole) * 60)).padStart(2, '0')}'`;
}

const pointText = (p: VedicPoint): string =>
  `${sign(p.sign)} ${degreeText(p.degree)} (${NAKSHATRAS[p.nakshatra.nakshatra]} pada ${p.nakshatra.pada})`;

/** The facts the AI reads, one per line; the current dasha is the one the view found for today. */
export function vedicChartFacts(vedic: VedicView, gender: Gender): string {
  const { chart } = vedic;
  const lines: string[] = [];
  const lagna = chart.lagna;
  const first = lagna ? lagna.sign : chart.grahas.get(Graha.MOON)!.sign;
  lines.push(`Gender: ${gender === Gender.MALE ? 'male' : 'female'} | Exact birth time: ${vedic.hasTime ? 'yes' : 'no'}`);
  lines.push('Zodiac: sidereal, Lahiri ayanamsa; whole-sign houses; mean nodes.');
  lines.push(
    lagna
      ? `D1 lagna: ${pointText(lagna)}; lagna lord ${GRAHA_NAMES[rashiLord(lagna.sign)]}.`
      : `D1 lagna: unknown (no birth time); houses below are counted from the Moon sign ${sign(first)} (Chandra lagna).`,
  );
  lines.push('D1 grahas:');
  for (const g of GRAHAS) {
    const p = chart.grahas.get(g)!;
    const flags = [
      `house ${houseFrom(p.sign, first)}`,
      g === Graha.RAHU || g === Graha.KETU ? null : DIGNITY[p.dignity],
      p.retrograde ? 'retrograde' : null,
      p.combust ? 'combust' : null,
      vedic.vargottama.includes(g) ? 'vargottama' : null,
    ].filter((x): x is string => x !== null);
    lines.push(`- ${GRAHA_NAMES[g]}: ${pointText(p)}; ${flags.join(', ')}`);
  }
  lines.push(
    `D1 house lords: ${Array.from({ length: 12 }, (_, i) => {
      const lord = rashiLord(signFrom(first, i + 1));
      return `${i + 1} ${GRAHA_NAMES[lord]} (in house ${houseFrom(chart.grahas.get(lord)!.sign, first)})`;
    }).join('; ')}.`,
  );
  for (const varga of [Varga.D9, Varga.D10]) {
    const vchart = vedic.vargas.get(varga)!;
    const vFirst = vchart.lagnaSign ?? vchart.signs.get(Graha.MOON)!;
    const placements = GRAHAS.map((g) => `${GRAHA_NAMES[g]} ${sign(vchart.signs.get(g)!)} (house ${houseFrom(vchart.signs.get(g)!, vFirst)})`);
    lines.push(
      `D${varga} lagna: ${vchart.lagnaSign !== null ? sign(vchart.lagnaSign) : `unknown, counted from the Moon in ${sign(vFirst)}`}; ${placements.join('; ')}.`,
    );
  }
  const d9 = vedic.vargas.get(Varga.D9)!;
  if (lagna) {
    const lord = rashiLord(lagna.sign);
    lines.push(`D1 lagna lord ${GRAHA_NAMES[lord]} sits in ${sign(d9.signs.get(lord)!)} in D9.`);
    const tenthLord = rashiLord(signFrom(lagna.sign, 10));
    const d10 = vedic.vargas.get(Varga.D10)!;
    lines.push(
      `D1 10th lord ${GRAHA_NAMES[tenthLord]} sits in ${sign(d10.signs.get(tenthLord)!)}, house ${houseFrom(d10.signs.get(tenthLord)!, d10.lagnaSign!)} of D10.`,
    );
  }
  lines.push(
    `Chara karakas: ${KARAKAS.map(([k, name]) => {
      const g = vedic.karakas.get(k)!;
      return `${name} ${GRAHA_NAMES[g]} ${degreeText(chart.grahas.get(g)!.degree)}`;
    }).join('; ')}.`,
  );
  if (vedic.upapada !== null && lagna) {
    const second = signFrom(vedic.upapada, 2);
    lines.push(
      `Upapada lagna (UL): ${sign(vedic.upapada)} (house ${houseFrom(vedic.upapada, lagna.sign)}), lord ${GRAHA_NAMES[rashiLord(vedic.upapada)]}; 2nd from UL: ${sign(second)}, lord ${GRAHA_NAMES[rashiLord(second)]}.`,
    );
  }
  const moon = chart.grahas.get(Graha.MOON)!;
  const info = NAKSHATRA_INFO[moon.nakshatra.nakshatra]!;
  lines.push(
    `Birth nakshatra (Moon): ${NAKSHATRAS[info.index]} pada ${moon.nakshatra.pada}, ruled by ${GRAHA_NAMES[info.lord]}, gana ${GANA[info.gana]}, yoni ${yoni(info.yoni)}${moon.nakshatra.edgeDistance < 0.5 ? '; near a nakshatra edge, sensitive to the birth time' : ''}.`,
  );
  const now = vedic.currentDasha;
  if (now) {
    const md = now.mahadasha;
    lines.push(`Vimshottari dasha now: ${GRAHA_NAMES[md.lord]} mahadasha ${yearOfJd(md.startJd)}–${yearOfJd(md.endJd)}, ${GRAHA_NAMES[now.antardasha.lord]} antardasha until ${yearOfJd(now.antardasha.endJd)}.`);
    const subs = md.antardashas.filter((ad) => ad.endJd > now.antardasha.startJd);
    lines.push(`Antardashas from now: ${subs.map((ad) => `${GRAHA_NAMES[ad.lord]} ${yearOfJd(ad.startJd)}–${yearOfJd(ad.endJd)}`).join('; ')}.`);
    const nextIndex = vedic.dashas.indexOf(md) + 1;
    const next = vedic.dashas.slice(nextIndex, nextIndex + 4);
    if (next.length > 0) {
      lines.push(`Next mahadashas: ${next.map((d) => `${GRAHA_NAMES[d.lord]} ${yearOfJd(d.startJd)}–${yearOfJd(d.endJd)}`).join('; ')}.`);
    }
  }
  lines.push(
    vedic.yogas.length > 0
      ? `Strongest yogas (read these, at most three): ${vedic.yogas
          .map((m) => `${YOGA_NAMES[m.yoga]} [${m.grahas.map((g) => GRAHA_NAMES[g]).join(', ')}${m.houses.length ? `; houses ${m.houses.join(', ')}` : ''}${m.fromMoon ? '; from the Moon' : ''}]`)
          .join('; ')}.`
      : 'Strongest yogas: none stands out.',
  );
  const doshas = vedic.allYogas.filter((m) => m.yoga === Yoga.MANGLIK || m.yoga === Yoga.KALA_SARPA || m.yoga === Yoga.PITRU);
  lines.push(`Doshas present: ${doshas.length > 0 ? [...new Set(doshas.map((m) => YOGA_NAMES[m.yoga]))].join(', ') : 'none'}.`);
  // The D9 lagna lord, for the self pillar.
  if (d9.lagnaSign !== null) lines.push(`D9 lagna lord: ${GRAHA_NAMES[rashiLord(d9.lagnaSign)]} in ${sign(vargaSign(chart.grahas.get(rashiLord(d9.lagnaSign))!.longitude, Varga.D9))} in D9.`);
  return lines.join('\n');
}

/** A short, stable id of this chart (local cache keys only; never sent anywhere). */
export function vedicChartId(vedic: VedicView): string {
  const seed = `${vedic.chart.jd.toFixed(5)}|${vedic.chart.lagna?.longitude.toFixed(3) ?? 'moon'}`;
  // FNV-1a, 32 bits.
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

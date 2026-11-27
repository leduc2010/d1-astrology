import { mod } from '../util';
import { RASHI_SPAN, RASHIS } from './graha';

/** Divisional charts (vargas) supported, by their division number. */
export enum Varga {
  D1 = 1,
  D7 = 7,
  D9 = 9,
  D10 = 10,
  D24 = 24,
  D60 = 60,
}

export const VARGAS: readonly Varga[] = [Varga.D1, Varga.D9, Varga.D10, Varga.D7, Varga.D24, Varga.D60];

/** Odd signs in the Vedic sense are Aries, Gemini, Leo… (index 0, 2, 4…). */
const isOddSign = (sign: number): boolean => sign % 2 === 0;

/**
 * Sign of sidereal longitude [lon] in [varga], by the Parashari rules:
 * - D9: the whole zodiac in 108 parts from Aries (movable/fixed/dual starts fall out of this).
 * - D10: odd signs count from the sign itself, even signs from the 9th.
 * - D7: odd signs from the sign itself, even signs from the 7th.
 * - D24: odd signs from Leo, even signs from Cancer.
 * - D60: from the sign itself.
 */
export function vargaSign(lon: number, varga: Varga): number {
  const l = mod(lon, 360);
  const sign = Math.floor(l / RASHI_SPAN);
  const degree = l - sign * RASHI_SPAN;
  const part = Math.min(varga - 1, Math.floor((degree * varga) / RASHI_SPAN));
  switch (varga) {
    case Varga.D1:
      return sign;
    case Varga.D9:
      return mod(Math.floor((l * 9) / RASHI_SPAN), RASHIS);
    case Varga.D10:
      return mod((isOddSign(sign) ? sign : sign + 8) + part, RASHIS);
    case Varga.D7:
      return mod((isOddSign(sign) ? sign : sign + 6) + part, RASHIS);
    case Varga.D24:
      return mod((isOddSign(sign) ? 4 : 3) + part, RASHIS);
    case Varga.D60:
      return mod(sign + part, RASHIS);
  }
}

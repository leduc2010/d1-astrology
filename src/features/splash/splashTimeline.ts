/**
 * The splash timeline, transcribed from the design file `lich-viet-splash_2.html`. Every CSS
 * animation keeps its delay, duration, timing function, iteration count, direction and fill mode,
 * and every value is a pure function of the time since the splash first drew: the UI thread
 * evaluates one clock per frame, and tests can check any moment.
 *
 * Reduced motion follows the design file's own rule (`animation-duration: .01ms`, delay 0, one
 * iteration): one-shot animations show their end state at once and loops stay at rest.
 */

export type Bezier = readonly [number, number, number, number];

/** The CSS timing functions the design file uses. */
export const SplashEasing = {
  linear: [0, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
  /** `cubic-bezier(.2,.7,.2,1)`: rises fast, settles long. */
  rise: [0.2, 0.7, 0.2, 1],
  /** `cubic-bezier(.65,0,.35,1)`: the ring strokes. */
  draw: [0.65, 0, 0.35, 1],
  /** `cubic-bezier(.45,0,.2,1)`: the moon phase. */
  phase: [0.45, 0, 0.2, 1],
  /** `cubic-bezier(.6,0,.3,1)`: the loader bar. */
  load: [0.6, 0, 0.3, 1],
} as const satisfies Record<string, Bezier>;

export type Fill = 'none' | 'forwards' | 'both';

/** One CSS animation's timing (ms). */
export type CssAnimation = {
  readonly delay: number;
  readonly duration: number;
  readonly easing: Bezier;
  /** `Infinity` for a loop. */
  readonly iterations: number;
  readonly alternate: boolean;
  readonly fill: Fill;
};

function once(delay: number, duration: number, easing: Bezier, fill: Fill = 'both'): CssAnimation {
  return { delay, duration, easing, iterations: 1, alternate: false, fill };
}

function loop(delay: number, duration: number, easing: Bezier, alternate = false): CssAnimation {
  return { delay, duration, easing, iterations: Infinity, alternate, fill: 'none' };
}

const E = SplashEasing;

/** Each animation of the design file, by the element it moves. */
export const SplashTimeline = {
  nebulaIn: once(0, 1400, E.easeOut),
  nebulaDrift: loop(1400, 22000, E.easeInOut, true),
  ringOuter: once(350, 1500, E.draw, 'forwards'),
  ringInner: once(600, 1300, E.draw, 'forwards'),
  ticksIn: once(700, 1400, E.rise),
  spin: loop(2000, 120000, E.linear),
  innerIn: once(1000, 1000, E.rise),
  haloIn: once(1100, 1600, E.rise),
  haloBreathe: loop(2700, 4500, E.easeInOut),
  moonIn: once(1200, 1400, E.rise),
  moonGlow: loop(2700, 4500, E.easeInOut),
  moonPhase: once(1200, 1800, E.phase),
  wordIn: once(1900, 1200, E.rise),
  wordSheen: once(2900, 1600, E.easeInOut),
  tagIn: once(2500, 900, E.easeOut),
  loaderIn: once(2900, 800, E.easeOut),
  loaderBar: loop(2900, 2200, E.load),
  /** The file starts it at 3.4 s; moved to 2.4 s (owner's choice) so the whole streak shows before the splash leaves. */
  meteor: loop(2400, 9000, E.easeOut),
} as const;

/** The twelve dial dots fade in one after another from 1 s, 60 ms apart. */
export const DOT_FIRST_DELAY = 1000;
export const DOT_STAGGER = 60;
export const DOT_FADE = once(0, 600, E.easeOut);
/** Star fade-in and twinkle (each star has its own two delays). */
export const STAR_IN_MS = 1200;
export const STAR_TWINKLE_MS = 5000;
export const STAR_TWINKLE_LOW = 0.15;

/**
 * The splash stays at least this long, and until the app's start-up data is ready: long enough for
 * the tagline, loader, halo breathing and the first meteor to show (owner's choice, 2026-11-16),
 * then 1.5 s more so the finished scene can be seen before it leaves (owner's choice, 2026-12-04).
 */
export const SPLASH_MIN_MS = 5100;

/** The 390 × 844 frame the design file draws in; positions scale from it. */
export const DESIGN_FRAME = { width: 390, height: 844 } as const;

/** One star: position in the design frame, size, peak opacity, glow and its two delays. */
export type SplashStar = {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly opacity: number;
  /** Glow radius (CSS `box-shadow: 0 0 Npx`), 0 for none. */
  readonly glow: number;
  readonly inDelay: number;
  readonly twinkleDelay: number;
};

// [left, top, size, opacity, fade-in delay s, twinkle delay s, glow px], in the file's order.
const STAR_ROWS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [177, 469, 1.5, 0.55, 1.21, 2.97, 0],
  [309, 400, 1, 0.35, 0.49, 1.86, 0],
  [311, 579, 1, 0.63, 0.62, 3.43, 0],
  [284, 543, 2, 0.33, 0.15, 4.66, 8],
  [232, 648, 1, 0.54, 1.2, 4.27, 0],
  [247, 420, 1.5, 0.66, 0.63, 3.83, 0],
  [356, 78, 1, 0.47, 0.4, 2.55, 0],
  [34, 638, 1.5, 0.36, 0.48, 1.75, 0],
  [14, 572, 1, 0.42, 1.28, 4.16, 0],
  [375, 336, 1, 0.61, 0.36, 4.06, 0],
  [161, 767, 1, 0.44, 0.23, 1.47, 0],
  [175, 166, 1, 0.53, 0.6, 3.18, 0],
  [378, 10, 2, 0.47, 1.25, 3.09, 8],
  [155, 711, 2.4, 0.62, 0.15, 1.74, 10],
  [173, 18, 2, 0.48, 0.49, 1.78, 8],
  [42, 488, 1, 0.31, 0.58, 4.07, 0],
  [56, 492, 2, 0.37, 0.6, 4.11, 8],
  [124, 197, 2.4, 0.4, 1.06, 5.82, 10],
  [82, 789, 1.5, 0.63, 0.65, 2.06, 0],
  [22, 799, 1, 0.71, 0.61, 3.29, 0],
  [346, 413, 2, 0.4, 1.04, 2.31, 8],
  [93, 469, 2, 0.34, 0.38, 5.04, 8],
  [288, 67, 1.5, 0.55, 0.18, 1.88, 0],
  [143, 741, 1, 0.66, 1.0, 4.34, 0],
  [60, 39, 1, 0.56, 0.56, 2.81, 0],
  [21, 501, 1, 0.57, 1.05, 3.33, 0],
  [382, 72, 2, 0.5, 0.16, 4.9, 8],
  [284, 116, 1, 0.49, 0.99, 5.59, 0],
  [334, 352, 1, 0.77, 0.84, 4.34, 0],
  [151, 488, 1, 0.35, 0.25, 2.28, 0],
  [164, 281, 2.4, 0.62, 0.67, 5.03, 10],
  [39, 625, 1, 0.47, 0.21, 1.3, 0],
  [366, 103, 2, 0.66, 0.73, 5.32, 8],
  [146, 127, 2, 0.41, 0.32, 4.94, 8],
  [255, 372, 1, 0.52, 0.43, 3.96, 0],
  [309, 629, 1, 0.78, 0.6, 3.93, 0],
  [126, 122, 1.5, 0.49, 1.26, 2.43, 0],
  [32, 814, 1, 0.36, 0.71, 5.42, 0],
];

export const SPLASH_STARS: readonly SplashStar[] = STAR_ROWS.map(([x, y, size, opacity, inS, twinkleS, glow]) => ({
  x,
  y,
  size,
  opacity,
  glow,
  inDelay: Math.round(inS * 1000),
  twinkleDelay: Math.round(twinkleS * 1000),
}));

/** The dial, in the design file's 240 × 240 SVG units. */
export const DIAL = {
  size: 240,
  center: 120,
  ringOuter: { r: 116, opacity: 0.6, width: 1 },
  ringInner: { r: 100, opacity: 0.22, width: 0.8 },
  /** 72 ticks every 5°; every sixth is a major tick. */
  tickStep: 5,
  majorTick: { from: 105, to: 114, opacity: 0.85, width: 1.3 },
  minorTick: { from: 109, to: 114, opacity: 0.35, width: 0.7 },
  /** 12 dots at 15° + 30°·i; every third is large. */
  dotRadius: 92,
  dotStart: 15,
  largeDot: { r: 1.9, opacity: 0.9 },
  smallDot: { r: 1.1, opacity: 0.5 },
  inner: { r: 58, strokeOpacity: 0.3, width: 0.8 },
  /** The halo disc is inset 30 from the dial. */
  haloInset: 30,
  moon: { r: 24, baseOpacity: 0.07, shadeR: 22.5, shadeTravel: 11 },
} as const;

// ---------------------------------------------------------------- CSS semantics

/** CSS `cubic-bezier()` at [x] (0..1). */
export function cubicBezier(curve: Bezier, x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = curve[0];
  const y1 = curve[1];
  const x2 = curve[2];
  const y2 = curve[3];
  if (x1 === y1 && x2 === y2) return x;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  // Solve x(s) = x: Newton first, bisection when the slope is too flat.
  let s = x;
  let solved = false;
  for (let i = 0; i < 8; i++) {
    const error = ((ax * s + bx) * s + cx) * s - x;
    if (Math.abs(error) < 1e-7) {
      solved = true;
      break;
    }
    const slope = (3 * ax * s + 2 * bx) * s + cx;
    if (Math.abs(slope) < 1e-6) break;
    s -= error / slope;
  }
  if (!solved || s < 0 || s > 1) {
    let lo = 0;
    let hi = 1;
    s = x;
    for (let i = 0; i < 40; i++) {
      const value = ((ax * s + bx) * s + cx) * s;
      if (Math.abs(value - x) < 1e-7) break;
      if (value < x) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
  }
  return ((ay * s + by) * s + cy) * s;
}

/**
 * Where [animation] is in its keyframes at [t] ms (0..1, before the timing function), or -1 when
 * it does not apply (before its delay without backwards fill, after its end without forwards fill).
 */
export function cssProgress(animation: CssAnimation, t: number, reduced: boolean): number {
  'worklet';
  if (reduced) return animation.fill === 'none' ? -1 : 1;
  const local = t - animation.delay;
  if (local < 0) return animation.fill === 'both' ? 0 : -1;
  const total = animation.duration * animation.iterations;
  if (local >= total) {
    if (animation.fill === 'none') return -1;
    return animation.alternate && (animation.iterations - 1) % 2 === 1 ? 0 : 1;
  }
  const iteration = Math.floor(local / animation.duration);
  const progress = (local - iteration * animation.duration) / animation.duration;
  return animation.alternate && iteration % 2 === 1 ? 1 - progress : progress;
}

/** A two-keyframe property: [from] → [to] eased, or [base] when the animation does not apply. */
export function tween(animation: CssAnimation, t: number, reduced: boolean, from: number, to: number, base: number): number {
  'worklet';
  const p = cssProgress(animation, t, reduced);
  if (p < 0) return base;
  return from + (to - from) * cubicBezier(animation.easing, p);
}

/** A many-keyframe property; CSS applies the timing function inside each keyframe interval. */
export function keyframes(
  animation: CssAnimation,
  t: number,
  reduced: boolean,
  offsets: readonly number[],
  values: readonly number[],
  base: number,
): number {
  'worklet';
  const p = cssProgress(animation, t, reduced);
  if (p < 0) return base;
  let i = 0;
  while (i < offsets.length - 2 && p > offsets[i + 1]) i++;
  const span = offsets[i + 1] - offsets[i];
  const local = span <= 0 ? 1 : Math.min(1, Math.max(0, (p - offsets[i]) / span));
  return values[i] + (values[i + 1] - values[i]) * cubicBezier(animation.easing, local);
}

// ---------------------------------------------------------------- element values

const T = SplashTimeline;
const HALF = [0, 0.5, 1] as const;

export function starOpacity(star: SplashStar, t: number, reduced: boolean): number {
  'worklet';
  // `twinkle` is listed after `starIn`, so once it runs it owns the opacity.
  const twinkle = { delay: star.twinkleDelay, duration: STAR_TWINKLE_MS, easing: E.easeInOut, iterations: Infinity, alternate: false, fill: 'none' as const };
  if (cssProgress(twinkle, t, reduced) >= 0) {
    return keyframes(twinkle, t, reduced, HALF, [star.opacity, STAR_TWINKLE_LOW, star.opacity], star.opacity);
  }
  const fadeIn = { delay: star.inDelay, duration: STAR_IN_MS, easing: E.easeOut, iterations: 1, alternate: false, fill: 'both' as const };
  return tween(fadeIn, t, reduced, 0, star.opacity, 0);
}

export function starScale(star: SplashStar, t: number, reduced: boolean): number {
  'worklet';
  const fadeIn = { delay: star.inDelay, duration: STAR_IN_MS, easing: E.easeOut, iterations: 1, alternate: false, fill: 'both' as const };
  return tween(fadeIn, t, reduced, 0.2, 1, 1);
}

export type Nebula = { opacity: number; x: number; y: number; scale: number };

export function nebula(t: number, reduced: boolean): Nebula {
  'worklet';
  return {
    opacity: tween(T.nebulaIn, t, reduced, 0, 1, 1),
    x: tween(T.nebulaDrift, t, reduced, 0, -18, 0),
    y: tween(T.nebulaDrift, t, reduced, 0, 14, 0),
    scale: tween(T.nebulaDrift, t, reduced, 1, 1.06, 1),
  };
}

/** How much of a ring is drawn (0..1); it starts at 12 o'clock and runs clockwise. */
export function ringDrawn(animation: CssAnimation, t: number, reduced: boolean): number {
  'worklet';
  return tween(animation, t, reduced, 0, 1, 0);
}

/** The tick-and-dot wheel: fades in turning 24° into place, then spins once every 2 minutes. */
export function ticks(t: number, reduced: boolean): { opacity: number; rotate: number } {
  'worklet';
  return {
    opacity: tween(T.ticksIn, t, reduced, 0, 1, 1),
    rotate: tween(T.ticksIn, t, reduced, -24, 0, 0) + tween(T.spin, t, reduced, 0, 360, 0),
  };
}

export function dotOpacity(index: number, t: number, reduced: boolean): number {
  'worklet';
  const fade = { ...DOT_FADE, delay: DOT_FIRST_DELAY + DOT_STAGGER * index };
  return tween(fade, t, reduced, 0, 1, 0);
}

export function inner(t: number, reduced: boolean): { opacity: number; scale: number } {
  'worklet';
  return { opacity: tween(T.innerIn, t, reduced, 0, 1, 1), scale: tween(T.innerIn, t, reduced, 0.7, 1, 1) };
}

export function halo(t: number, reduced: boolean): { opacity: number; scale: number } {
  'worklet';
  // `breathe` is listed after `halo`, so once it runs it owns both properties.
  if (cssProgress(T.haloBreathe, t, reduced) >= 0) {
    return {
      opacity: keyframes(T.haloBreathe, t, reduced, HALF, [1, 0.75, 1], 1),
      scale: keyframes(T.haloBreathe, t, reduced, HALF, [1, 1.08, 1], 1),
    };
  }
  return { opacity: tween(T.haloIn, t, reduced, 0, 1, 1), scale: tween(T.haloIn, t, reduced, 0.4, 1, 1) };
}

export function moon(t: number, reduced: boolean): { opacity: number; scale: number; shade: number } {
  'worklet';
  return {
    opacity: tween(T.moonIn, t, reduced, 0, 1, 1),
    scale: tween(T.moonIn, t, reduced, 0.85, 1, 1),
    shade: tween(T.moonPhase, t, reduced, 0, DIAL.moon.shadeTravel, 0),
  };
}

/** The moon's glow (`drop-shadow`): blur radius and alpha, alpha 0 before it starts. */
export function moonGlow(t: number, reduced: boolean): { blur: number; alpha: number } {
  'worklet';
  return {
    blur: keyframes(T.moonGlow, t, reduced, HALF, [10, 18, 10], 0),
    alpha: keyframes(T.moonGlow, t, reduced, HALF, [0.55, 0.85, 0.55], 0),
  };
}

export type Word = { opacity: number; y: number; letterSpacing: number; blur: number; sheen: number };

/** The wordmark; [sheen] is the CSS background-position in percent (100 → 0). */
export function word(t: number, reduced: boolean): Word {
  'worklet';
  return {
    opacity: tween(T.wordIn, t, reduced, 0, 1, 1),
    y: tween(T.wordIn, t, reduced, 14, 0, 0),
    letterSpacing: tween(T.wordIn, t, reduced, 10, 0.5, 0.5),
    blur: tween(T.wordIn, t, reduced, 6, 0, 0),
    sheen: tween(T.wordSheen, t, reduced, 100, 0, 100),
  };
}

export function tagline(t: number, reduced: boolean): { opacity: number; y: number } {
  'worklet';
  return { opacity: tween(T.tagIn, t, reduced, 0, 1, 1), y: tween(T.tagIn, t, reduced, 8, 0, 0) };
}

/** The loader block's opacity and the bar's offset as a multiple of its own width (-1 → 2.5). */
export function loader(t: number, reduced: boolean): { opacity: number; bar: number } {
  'worklet';
  return { opacity: tween(T.loaderIn, t, reduced, 0, 1, 1), bar: tween(T.loaderBar, t, reduced, -1, 2.5, 0) };
}

/** The meteor: opacity, slide along its own axis (px) and stretch. */
export function meteor(t: number, reduced: boolean): { opacity: number; x: number; scaleX: number } {
  'worklet';
  return {
    opacity: keyframes(T.meteor, t, reduced, [0, 0.03, 0.1, 1], [0, 0.9, 0, 0], 0),
    x: keyframes(T.meteor, t, reduced, [0, 0.1, 1], [0, -170, 0], 0),
    scaleX: keyframes(T.meteor, t, reduced, [0, 0.1, 1], [0.3, 1, 1], 1),
  };
}

// ---------------------------------------------------------------- moon shape

function f(n: number): number {
  'worklet';
  return Number(n.toFixed(3));
}

/**
 * The lit part of the moon: the disc of radius [r] minus the shade disc of radius [shadeR] whose
 * centre sits [offset] to the right (the design file's SVG mask, drawn as one path).
 */
export function moonPath(cx: number, cy: number, r: number, shadeR: number, offset: number): string {
  'worklet';
  const ring = (x: number, radius: number) =>
    `M${f(x - radius)} ${f(cy)}a${radius} ${radius} 0 1 0 ${f(2 * radius)} 0a${radius} ${radius} 0 1 0 ${f(-2 * radius)} 0Z`;
  if (offset <= r - shadeR) {
    // The shade sits wholly inside: a thin ring of light (drawn with the even-odd rule).
    return ring(cx, r) + ring(cx + offset, shadeR);
  }
  if (offset >= r + shadeR) return ring(cx, r);
  // The circles cross at x = a (relative to the moon's centre), y = ±h.
  const a = (offset * offset + r * r - shadeR * shadeR) / (2 * offset);
  const h = Math.sqrt(Math.max(0, r * r - a * a));
  const top = `${f(cx + a)} ${f(cy - h)}`;
  const bottom = `${f(cx + a)} ${f(cy + h)}`;
  // Moon edge: top → left → bottom (counter-clockwise); the long way round when the crossing is right of centre.
  const moonLarge = a > 0 ? 1 : 0;
  // Shade edge back: bottom → left → top (clockwise); the long way when the crossing is right of its centre.
  const shadeLarge = a - offset > 0 ? 1 : 0;
  return `M${top}A${r} ${r} 0 ${moonLarge} 0 ${bottom}A${shadeR} ${shadeR} 0 ${shadeLarge} 1 ${top}Z`;
}
